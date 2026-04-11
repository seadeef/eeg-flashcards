#!/usr/bin/env python3
"""
Recover marker labels from XDF files where string data was lost (int8 truncation).

Uses the deterministic marker sequence from loop.js and the trial order from
the output JSON to reconstruct what each marker should have been.

Marker sequence per trial:
  Encode:   encode_fixation_onset, encode_cue_onset, encode_pair_onset,
            encode_jol_onset, encode_jol_response
  Retrieve: retrieve_fixation_onset, retrieve_cue_onset, retrieve_reveal_onset,
            retrieve_grade_onset, retrieve_grade_response

Full session: session_start + (160 trials × 5 markers) + session_end = 802

Usage:
  python3 recover_markers.py <xdf_file> <output_json> [--csv out.csv]
"""

import argparse
import json
import csv
import sys
import pyxdf

ENCODE_MARKERS = [
    "encode_fixation_onset",
    "encode_cue_onset",
    "encode_pair_onset",
    "encode_jol_onset",
    "encode_jol_response",
]

RETRIEVE_MARKERS = [
    "retrieve_fixation_onset",
    "retrieve_cue_onset",
    "retrieve_reveal_onset",
    "retrieve_grade_onset",
    "retrieve_grade_response",
]


def build_expected_sequence(trials):
    """Build the full expected marker sequence from the trial order."""
    seq = [{"event": "session_start", "trial_type": None, "pair_index": None,
            "slot_index": None, "response": None}]

    for trial in trials:
        trial_type = trial["trial_type"]
        pair_index = trial["pair_index"]
        slot_index = trial["slot_index"]
        response = trial.get("jol") if trial_type == "encode" else trial.get("grade")
        markers = ENCODE_MARKERS if trial_type == "encode" else RETRIEVE_MARKERS

        for marker in markers:
            entry = {
                "event": marker,
                "trial_type": trial_type,
                "pair_index": pair_index,
                "slot_index": slot_index,
                "response": None,
            }
            if marker.endswith("_response"):
                entry["response"] = response
            seq.append(entry)

    seq.append({"event": "session_end", "trial_type": None, "pair_index": None,
                "slot_index": None, "response": None})
    return seq


def main():
    parser = argparse.ArgumentParser(description="Recover marker labels from XDF files")
    parser.add_argument("xdf_file", help="Path to XDF file")
    parser.add_argument("output_json", help="Path to participant output JSON")
    parser.add_argument("--csv", dest="csv_out", help="Write results to CSV file")
    args = parser.parse_args()

    # Load output JSON
    with open(args.output_json) as f:
        output = json.load(f)

    participant_id = output["participant_id"]
    trials = output["trials"]

    # Build expected marker sequence
    expected = build_expected_sequence(trials)

    # Load XDF marker timestamps
    streams, _ = pyxdf.load_xdf(args.xdf_file, verbose=0)
    timestamps = None
    for s in streams:
        stype = s["info"]["type"]
        stype = stype[0] if isinstance(stype, list) else stype
        if stype.lower() in ("markers", "marker"):
            if len(s["time_stamps"]) > 0:
                timestamps = s["time_stamps"]
                break

    if timestamps is None:
        print("No marker timestamps found in XDF file.", file=sys.stderr)
        sys.exit(1)

    n_markers = len(timestamps)
    n_expected = len(expected)

    if n_markers > n_expected:
        print(f"WARNING: XDF has {n_markers} markers but expected at most {n_expected}. "
              f"There may have been breaks.", file=sys.stderr)

    # Pair timestamps with labels
    rows = []
    for i, ts in enumerate(timestamps):
        if i < n_expected:
            entry = expected[i]
            rows.append({
                "marker_index": i,
                "timestamp": ts,
                "event": entry["event"],
                "trial_type": entry["trial_type"] or "",
                "pair_index": entry["pair_index"] if entry["pair_index"] is not None else "",
                "slot_index": entry["slot_index"] if entry["slot_index"] is not None else "",
                "response": entry["response"] if entry["response"] is not None else "",
                "participant_id": participant_id,
            })
        else:
            rows.append({
                "marker_index": i,
                "timestamp": ts,
                "event": "UNKNOWN",
                "trial_type": "",
                "pair_index": "",
                "slot_index": "",
                "response": "",
                "participant_id": participant_id,
            })

    # Print summary
    print(f"Participant:       {participant_id}")
    print(f"XDF markers:       {n_markers}")
    print(f"Expected markers:  {n_expected}")
    print(f"Matched:           {min(n_markers, n_expected)}")
    if n_markers < n_expected:
        last = rows[-1]
        print(f"Session incomplete: last marker is {last['event']} (index {last['marker_index']})")
    print()

    # Print table
    print(f"{'Index':<7} {'Timestamp':<20} {'Event':<35} {'Type':<10} {'Pair':<6} {'Slot':<6} {'Resp':<6}")
    print("-" * 95)
    for r in rows:
        print(f"{r['marker_index']:<7} {r['timestamp']:<20.6f} {r['event']:<35} "
              f"{r['trial_type']:<10} {str(r['pair_index']):<6} {str(r['slot_index']):<6} {str(r['response']):<6}")

    # Write CSV if requested
    if args.csv_out:
        fields = ["marker_index", "timestamp", "event", "trial_type",
                   "pair_index", "slot_index", "response", "participant_id"]
        with open(args.csv_out, "w", newline="") as f:
            writer = csv.DictWriter(f, fieldnames=fields)
            writer.writeheader()
            writer.writerows(rows)
        print(f"\nCSV written to {args.csv_out}")


if __name__ == "__main__":
    main()
