//! The random calls. Each one picks its own arguments, valid or not, and books what should move.

use std::format;
use std::string::String;

use soroban_sdk::testutils::Ledger as _;
use soroban_sdk::BytesN;

use super::confirmations::{confirm, Published};
use super::money::{announce, deposit, withdraw};
use super::offers::{promise, set_limit, Offer};
use super::random_world::World;
use super::settlement::{
    expire, pay_signed, release, settle_with, stored, Application, Evidence, OTHER_REFUSED_ROW,
    REFUSED_ROW,
};
use super::setup::{merkle_proof, standard_config};
use super::vectors::other;
use crate::errors::Error;
use crate::hashing;
use crate::types::PromiseStatus::{Closed, OwedToAgent, OwedToFamily};

const HOUR: u64 = 3_600;
const DAY: u64 = 24 * HOUR;
/// Long enough to pass the grace time, the withdrawal notice and the end of a term.
const TIME_STEPS: [u64; 8] = [
    HOUR,
    DAY,
    8 * DAY,
    22 * DAY,
    22 * DAY,
    22 * DAY,
    200 * DAY,
    200 * DAY,
];

/// The name of the call, its arguments, and what happened. `Ok` names the kind of success.
pub type Step = (&'static str, String, Result<&'static str, Option<Error>>);

impl World {
    fn now(&self) -> u64 {
        self.d.env.ledger().timestamp()
    }

    pub fn promise(&mut self) -> Step {
        let (d, random, rows) = (&self.d, &mut self.random, &self.content.rows);
        let config = standard_config();
        // The list has two refusals in five rows, and they lead to more kinds of steps.
        let any_row = random.below(rows.len() as u64) as usize;
        let row = *random.pick(&[any_row, REFUSED_ROW, OTHER_REFUSED_ROW]);
        let salt = BytesN::from_array(&d.env, &core::array::from_fn(|_| random.below(256) as u8));
        let num = rows[row].num.clone();
        let term = config.term_min + random.below(config.term_max - config.term_min + 1);
        let offer = Offer {
            school: random.pick(&self.schools).clone(),
            source: self.content.source.clone(),
            code: hashing::code(&d.env, &self.content.source, &num, &salt).unwrap(),
            family: random.pick(&self.families).clone(),
            amount: random.amount(100),
            term_end: d.env.ledger().timestamp() + term,
        };
        let result = promise(d, &offer);
        let detail = format!(
            "#{} row {row} amount {}",
            self.applications.len(),
            offer.amount
        );
        if result.is_ok() {
            let evidence = Evidence {
                num,
                salt,
                result: rows[row].result,
                list_id: BytesN::from_array(&d.env, &[0; 32]),
                proof: merkle_proof(&d.env, &self.content.leaves, row),
            };
            self.applications.push(Application { offer, evidence });
        }
        ("promise", detail, result.map(|()| "promise"))
    }

    pub fn set_limit(&mut self) -> Step {
        let index = self.random.below(3) as usize;
        let limit = i128::from(self.random.below(400));
        let result = set_limit(&self.d, &self.schools[index], limit);
        let detail = format!("school {index} limit {limit}");
        ("set_limit", detail, result.map(|()| "set_limit"))
    }

    pub fn deposit(&mut self) -> Step {
        let amount = self.random.amount(80);
        deposit(&self.d, amount);
        self.paid_in += amount;
        ("deposit", format!("{amount}"), Ok("deposit"))
    }

    /// Publishes a new list or confirms an earlier one again, by one or two random checkers.
    pub fn publish(&mut self) -> Step {
        let now = self.now();
        let end = now + self.random.below(DAY + 1);
        // Short periods start after recent promises, long ones also test the oldest allowed start.
        let period = *self
            .random
            .pick(&[HOUR, DAY, standard_config().max_list_period]);
        let list = Published {
            source: self.content.source.clone(),
            file: BytesN::from_array(&self.d.env, &[1; 32]),
            root: self.content.root.clone(),
            start: end - 1 - self.random.below(period),
            end,
        };
        let again = !self.lists.is_empty() && self.random.below(4) == 0;
        let list = if again {
            self.random.pick(&self.lists).clone()
        } else {
            list
        };
        let mut result = Ok("confirm_list");
        for _ in 0..=self.random.below(3) {
            let checker = self.random.pick(&self.d.checkers);
            result = confirm(&self.d, checker, &list).map(|_| "confirm_list");
        }
        let detail = format!("from {} to {}", list.start, list.end);
        self.lists.push(list);
        ("confirm_list", detail, result)
    }

    pub fn settle(&mut self) -> Step {
        let Some((index, before)) = self.pick_application() else {
            return ("settle", String::new(), Err(Some(Error::NotFound)));
        };
        let a = &self.applications[index];
        let mut evidence = a.evidence.clone();
        if !self.lists.is_empty() {
            // Mostly a recent list, because an old one cannot decide a new promise.
            let recent = &self.lists[self.lists.len().saturating_sub(2)..];
            let any = self.random.below(4) == 0;
            let list = self.random.pick(if any { &self.lists } else { recent });
            evidence.list_id = list.id(&self.d);
        }
        if self.random.below(10) == 0 {
            evidence.result = other(evidence.result);
        }
        let result = settle_with(&self.d, a, &evidence);
        let amount = a.offer.amount;
        if result == Ok(OwedToAgent) {
            self.paid_out += amount;
            let family = self.family_of(index);
            self.received[family] += amount;
        }
        let name = result.map(|status| match (before, status) {
            (_, Closed) => "settle: approved",
            (_, OwedToFamily) => "settle: refusal recorded",
            (OwedToFamily, _) => "settle: waiting family paid",
            _ => "settle: family paid at once",
        });
        ("settle", format!("#{index} {:?}", evidence.result), name)
    }

    pub fn pay(&mut self) -> Step {
        let Some((index, before)) = self.pick_application() else {
            return ("pay", String::new(), Err(Some(Error::NotFound)));
        };
        let (d, offer) = (&self.d, &self.applications[index].offer);
        let late = self.now() - stored(d, offer).agent_paid_at > standard_config().late_grace;
        let to_agent = before == OwedToAgent;
        let fee = if to_agent && late {
            offer.amount / 100
        } else {
            0
        };
        let to = if to_agent {
            &d.contract.address
        } else {
            &offer.family
        };
        let due = offer.amount + fee;
        let result = pay_signed(d, offer, &self.payer, &self.payer, (to, due));
        if result.is_ok() && to_agent {
            self.paid_in += due;
        } else if result.is_ok() {
            let family = self.family_of(index);
            self.received[family] += due;
        }
        let name = result.map(|_| match (before, late) {
            (OwedToAgent, true) => "pay: agent, late",
            (OwedToAgent, false) => "pay: agent, in time",
            (OwedToFamily, _) => "pay: waiting family",
            _ => "pay: before a decision",
        });
        ("pay", format!("#{index} {due}"), name)
    }

    pub fn release(&mut self) -> Step {
        let Some((index, before)) = self.pick_application() else {
            return ("release", String::new(), Err(Some(Error::NotFound)));
        };
        let offer = &self.applications[index].offer;
        let amount = offer.amount + i128::from(self.random.below(4) / 3);
        let result = release(&self.d, offer, amount).map(|()| match before {
            OwedToFamily => "release: waiting family",
            _ => "release: before a decision",
        });
        ("release", format!("#{index} {amount}"), result)
    }

    pub fn expire(&mut self) -> Step {
        let Some((index, _)) = self.pick_application() else {
            return ("expire", String::new(), Err(Some(Error::NotFound)));
        };
        let result = expire(&self.d, &self.applications[index].offer);
        ("expire", format!("#{index}"), result.map(|()| "expire"))
    }

    pub fn announce(&mut self) -> Step {
        let amount = self.random.amount(150);
        let result = announce(&self.d, amount);
        (
            "announce_withdraw",
            format!("{amount}"),
            result.map(|()| "announce_withdraw"),
        )
    }

    pub fn withdraw(&mut self) -> Step {
        let amount = self.random.amount(60);
        let result = withdraw(&self.d, amount);
        if result.is_ok() {
            self.paid_out += amount;
            self.withdrawn += amount;
        }
        ("withdraw", format!("{amount}"), result.map(|()| "withdraw"))
    }

    pub fn pass_time(&mut self) -> Step {
        let seconds = *self.random.pick(&TIME_STEPS);
        let now = self.now() + seconds;
        self.d.env.ledger().set_timestamp(now);
        ("time", format!("+{seconds}"), Ok("time"))
    }
}
