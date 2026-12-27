//! 1,000 random sequences of calls. After every call the money and the totals must add up.

use core::ops::Range;
use std::println;

use super::random_world::{Successes, World};

const STEPS: usize = 60;

/// Every one of these must have succeeded in each group of sequences.
const EXPECTED: [&str; 18] = [
    "promise",
    "set_limit",
    "deposit",
    "confirm_list",
    "settle: approved",
    "settle: refusal recorded",
    "settle: family paid at once",
    "settle: waiting family paid",
    "pay: before a decision",
    "pay: waiting family",
    "pay: agent, in time",
    "pay: agent, late",
    "release: before a decision",
    "release: waiting family",
    "expire",
    "announce_withdraw",
    "withdraw",
    "time",
];

/// SplitMix64: small, and the same seed always gives the same sequence.
pub struct Random(pub u64);

impl Random {
    pub fn below(&mut self, end: u64) -> u64 {
        self.0 = self.0.wrapping_add(0x9e37_79b9_7f4a_7c15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xbf58_476d_1ce4_e5b9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94d0_49bb_1331_11eb);
        (z ^ (z >> 31)) % end
    }

    pub fn pick<'a, T>(&mut self, items: &'a [T]) -> &'a T {
        &items[self.below(items.len() as u64) as usize]
    }

    pub fn amount(&mut self, max: u64) -> i128 {
        i128::from(1 + self.below(max))
    }
}

fn run(seeds: Range<u64>) {
    let mut successes = Successes::new();
    for seed in seeds {
        let mut world = World::new(seed);
        for _ in 0..STEPS {
            if let Err(problem) = world.step() {
                let sequence = world.steps.join("\n  ");
                panic!("{problem}\nseed {seed}, sequence:\n  {sequence}");
            }
        }
        for (name, count) in world.successes {
            *successes.entry(name).or_default() += count;
        }
    }
    println!("{successes:#?}");
    for name in EXPECTED {
        assert!(successes.contains_key(name), "{name} never succeeded");
    }
}

// Four groups, so that they run at the same time.
#[test]
fn money_adds_up_in_sequences_0_to_249() {
    run(0..250);
}

#[test]
fn money_adds_up_in_sequences_250_to_499() {
    run(250..500);
}

#[test]
fn money_adds_up_in_sequences_500_to_749() {
    run(500..750);
}

#[test]
fn money_adds_up_in_sequences_750_to_999() {
    run(750..1_000);
}
