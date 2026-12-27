//! Several schools, families and open promises in one contract, driven by a seeded generator.
//! The money that should have moved is counted here, outside the contract.

use std::collections::BTreeMap;
use std::format;
use std::string::String;
use std::vec::Vec as StdVec;

use soroban_sdk::testutils::{Address as _, EnvTestConfig, Ledger as _};
use soroban_sdk::{Address, Env};

use super::confirmations::Published;
use super::money::{balance, mint};
use super::offers::{set_limit, NOW};
use super::random::Random;
use super::settlement::{owed_to_families, stored, Application};
use super::setup::{deploy_in, Deployment};
use super::vectors::{lists, List};
use crate::types::PromiseStatus::{self, Closed, OwedToFamily};

/// How often each step succeeded, so that a run in which nothing happens cannot pass.
pub type Successes = BTreeMap<&'static str, u32>;

pub struct World {
    pub d: Deployment<'static>,
    pub random: Random,
    pub content: List,
    pub schools: [Address; 3],
    pub families: [Address; 4],
    pub payer: Address,
    pub lists: StdVec<Published>,
    pub applications: StdVec<Application>,
    pub paid_in: i128,
    pub paid_out: i128,
    pub received: [i128; 4],
    pub withdrawn: i128,
    pub steps: StdVec<String>,
    pub successes: Successes,
}

impl World {
    pub fn new(seed: u64) -> Self {
        // Thousands of snapshot files would help nobody.
        let env = Env::new_with_config(EnvTestConfig {
            capture_snapshot_at_drop: false,
        });
        let d = deploy_in(env);
        d.env.ledger().set_timestamp(NOW);
        let payer = Address::generate(&d.env);
        mint(&d, &payer, 1_000_000);
        let world = Self {
            random: Random(seed),
            content: lists(&d.env).remove(0),
            schools: core::array::from_fn(|_| Address::generate(&d.env)),
            families: core::array::from_fn(|_| Address::generate(&d.env)),
            payer,
            lists: StdVec::new(),
            applications: StdVec::new(),
            paid_in: 0,
            paid_out: 0,
            received: [0; 4],
            withdrawn: 0,
            steps: StdVec::new(),
            successes: Successes::new(),
            d,
        };
        for school in &world.schools {
            set_limit(&world.d, school, 200).unwrap();
        }
        world
    }

    /// Makes one random call. A refusal with one of the contract's own errors is fine.
    pub fn step(&mut self) -> Result<(), String> {
        let (name, detail, result) = match self.random.below(20) {
            0..=2 => self.promise(),
            3 => self.set_limit(),
            4 => self.deposit(),
            5 | 6 => self.publish(),
            7..=11 => self.settle(),
            12 | 13 => self.pay(),
            14 => self.release(),
            15 => self.expire(),
            16 => self.announce(),
            17 => self.withdraw(),
            _ => self.pass_time(),
        };
        self.steps.push(format!("{name} {detail} -> {result:?}"));
        match result {
            Ok(success) => *self.successes.entry(success).or_default() += 1,
            Err(Some(_)) => {}
            Err(None) => return Err(format!("{name} failed without an error of the contract")),
        }
        self.check()
    }

    fn check(&self) -> Result<(), String> {
        let equal = |name: &str, seen: i128, expected: i128| {
            (seen == expected)
                .then_some(())
                .ok_or(format!("{name} is {seen} instead of {expected}"))
        };
        let d = &self.d;
        let promises: StdVec<_> = self
            .applications
            .iter()
            .map(|a| (&a.offer.school, stored(d, &a.offer)))
            .collect();
        equal(
            "reserve",
            d.contract.get_reserve(),
            self.paid_in - self.paid_out,
        )?;
        for school in &self.schools {
            let open = promises
                .iter()
                .filter(|(s, p)| *s == school && p.status != Closed);
            let expected = open.map(|(_, p)| p.amount).sum();
            equal(
                "open_total",
                d.contract.get_school(school).open_total,
                expected,
            )?;
        }
        let waiting = promises.iter().filter(|(_, p)| p.status == OwedToFamily);
        let expected = waiting.map(|(_, p)| p.amount).sum();
        equal("OwedToFamilyTotal", owed_to_families(d), expected)?;
        for (family, received) in self.families.iter().zip(self.received) {
            equal("family balance", balance(d, family), received)?;
        }
        equal("agent balance", balance(d, &d.agent), self.withdrawn)
    }

    /// Mostly an open promise, sometimes any, so that closed ones are tried again as well.
    pub fn pick_application(&mut self) -> Option<(usize, PromiseStatus)> {
        let all: StdVec<_> = self
            .applications
            .iter()
            .enumerate()
            .map(|(index, a)| (index, stored(&self.d, &a.offer).status))
            .collect();
        let open: StdVec<_> = all.iter().filter(|(_, s)| *s != Closed).copied().collect();
        let any = open.is_empty() || self.random.below(5) == 0;
        let from = if any { &all } else { &open };
        (!from.is_empty()).then(|| *self.random.pick(from))
    }

    pub fn family_of(&self, index: usize) -> usize {
        let family = &self.applications[index].offer.family;
        self.families.iter().position(|f| f == family).unwrap()
    }
}
