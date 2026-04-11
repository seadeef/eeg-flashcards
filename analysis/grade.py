#!/usr/bin/env python3
"""Grade retention test answers from S3 against flashcard data."""

import json
import sys
import boto3

BUCKET = "crux-answers"
REGION = "us-west-1"
FLASHCARDS_PATH = "web/flashcards.json"

def load_flashcards():
    with open(FLASHCARDS_PATH) as f:
        return json.load(f)

def grade(session, cards):
    correct, incorrect, skipped = 0, 0, 0
    wrong = []
    for a in session["answers"]:
        if a["answer"] == "":
            skipped += 1
        elif a["answer"].lower() == cards[a["pair_index"]]["english"].lower():
            correct += 1
        else:
            incorrect += 1
            wrong.append({
                "swahili": cards[a["pair_index"]]["swahili"],
                "expected": cards[a["pair_index"]]["english"],
                "given": a["answer"],
            })
    return correct, incorrect, skipped, wrong

def main():
    cards = load_flashcards()
    s3 = boto3.client("s3", region_name=REGION)

    resp = s3.list_objects_v2(Bucket=BUCKET)
    if "Contents" not in resp:
        print("No files found in bucket.")
        return

    files = [obj["Key"] for obj in resp["Contents"] if obj["Key"].endswith(".json")]

    for key in sorted(files):
        obj = s3.get_object(Bucket=BUCKET, Key=key)
        session = json.loads(obj["Body"].read())
        pid = session["participant_id"]
        n = session["n_cards"]
        answered = len(session["answers"])
        ended = session.get("end_time") is not None

        if answered == 0:
            print(f"\n{'='*50}")
            print(f"Participant: {pid}  (no answers yet)")
            continue

        correct, incorrect, skipped, wrong = grade(session, cards)
        pct = correct / n * 100

        print(f"\n{'='*50}")
        print(f"Participant: {pid}")
        print(f"Status:      {'complete' if ended else f'in progress ({answered}/{n})'}")
        print(f"Correct:     {correct}/{n} ({pct:.1f}%)")
        print(f"Incorrect:   {incorrect}/{n}")
        print(f"Skipped:     {skipped}/{n}")
        if wrong:
            print("Wrong answers:")
            for w in wrong:
                print(f"  {w['swahili']}: '{w['given']}' (correct: '{w['expected']}')")

    print()

if __name__ == "__main__":
    main()
