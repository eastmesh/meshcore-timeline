// Groups sorted clip starts into non-overlapping fixed-width slots.
pub fn slots(starts: &[i32], width: i32) -> Vec<std::ops::Range<usize>> {
    let mut groups = Vec::new();
    let mut first = 0;
    while first < starts.len() {
        let mut end = first + 1;
        while end < starts.len() && starts[end] - starts[first] < width {
            end += 1;
        }
        groups.push(first..end);
        first = end;
    }
    groups
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn nearby_messages_share_a_slot_without_losing_members() {
        assert_eq!(slots(&[3, 4, 6, 8], 3), vec![0..2, 2..4]);
    }

    #[test]
    fn empty_track_has_no_slots() {
        assert!(slots(&[], 3).is_empty());
    }
}
