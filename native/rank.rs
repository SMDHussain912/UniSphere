use std::{
    collections::HashMap,
    io::{self, BufRead},
};

// One weight row, then one sparse vector per candidate. IDs stay in Node.
fn main() -> io::Result<()> {
    let stdin = io::stdin();
    let mut lines = stdin.lock().lines();
    let header = lines.next().unwrap()?;
    let requirements: Vec<(f64, f64)> = header
        .split_whitespace()
        .map(|pair| {
            let (level, weight) = pair.split_once(':').unwrap();
            (level.parse().unwrap(), weight.parse().unwrap())
        })
        .collect();
    let total: f64 = requirements
        .iter()
        .map(|(min, weight)| weight * (min / 100.0))
        .sum();
    let mut top = Vec::new();
    let mut levels = HashMap::new();
    for (index, row) in lines.enumerate() {
        levels.clear();
        for pair in row?.split_whitespace() {
            let (id, level) = pair.split_once(':').unwrap();
            levels.insert(id.parse::<usize>().unwrap(), level.parse::<f64>().unwrap());
        }
        let mut earned = 0.0;
        let mut gaps = 0;
        for (i, &(min, importance)) in requirements.iter().enumerate() {
            let level = levels.get(&i).copied().unwrap_or(0.0);
            let weight = importance * (min / 100.0);
            if level >= min {
                earned += weight;
            } else {
                earned += (level / min) * weight;
                gaps += 1;
            }
        }
        let score = if total > 0.0 {
            ((earned / total) * 100.0).round() as u32
        } else {
            0
        };
        let pos = top.partition_point(|&(_, value, _)| value >= score);
        if pos < 50 {
            top.insert(pos, (index, score, gaps));
            top.truncate(50);
        }
    }
    for (index, score, gaps) in top {
        println!("{index} {score} {gaps}");
    }
    Ok(())
}
