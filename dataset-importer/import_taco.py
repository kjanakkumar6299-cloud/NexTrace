
import ast
import hashlib
import json
import os
import time

import requests
from datasets import load_dataset


# ==========================================
# CONFIGURATION
# ==========================================

API_URL = os.getenv(
    "ALGOX_IMPORT_API",
    "http://localhost:8090/api/algox/import"
)

MAX_QUESTIONS = int(os.getenv("MAX_QUESTIONS", "10000"))

BATCH_SIZE = 100

DATASET_NAME = "BAAI/TACO"

BASE_URL = (
    "https://huggingface.co/datasets/"
    "BAAI/TACO/resolve/main/ALL/"
)

PARQUET_FILES = [
    BASE_URL + f"train-{i:05d}-of-00009.parquet"
    for i in range(9)
]

DSA_KEYWORDS = {
    "array", "string", "sorting", "search",
    "binary search", "data structure", "graph",
    "tree", "dynamic programming", "greedy",
    "linked list", "stack", "queue", "heap",
    "hash", "bit manipulation", "recursion",
    "backtracking", "range queries", "trie",
    "two pointers", "sliding window",
    "shortest path", "minimum spanning tree",
    "complete search", "amortized analysis"
}


# ==========================================
# HELPER FUNCTIONS
# ==========================================

def parse_list(value):

    if value is None:
        return []

    if isinstance(value, list):
        return value

    if isinstance(value, str):

        try:
            result = json.loads(value)

            if isinstance(result, list):
                return result

        except (json.JSONDecodeError, TypeError):
            pass

        try:
            result = ast.literal_eval(value)

            if isinstance(result, list):
                return result

        except (ValueError, SyntaxError):
            pass

    return []


def parse_json(value):

    if isinstance(value, dict):
        return value

    if isinstance(value, str):

        try:
            result = json.loads(value)

            if isinstance(result, dict):
                return result

        except (json.JSONDecodeError, TypeError):
            pass

    return {}


def normalize_difficulty(value):

    difficulty = str(value or "").strip().upper()

    if difficulty == "EASY":
        return "Easy"

    if difficulty == "MEDIUM":
        return "Medium"

    if difficulty in ("MEDIUM_HARD", "HARD", "VERY_HARD"):
        return "Hard"

    return "Medium"


def is_dsa_problem(tags, skill_types):

    all_tags = tags + skill_types

    searchable = " ".join(
        str(tag).lower()
        for tag in all_tags
    )

    return any(
        keyword in searchable
        for keyword in DSA_KEYWORDS
    )


def make_external_id(row):

    url = str(row.get("url") or "").strip()

    if url:
        unique_value = url
    else:
        unique_value = str(row.get("question") or "")

    return "taco_" + hashlib.sha256(
        unique_value.encode("utf-8")
    ).hexdigest()[:40]


# ==========================================
# CONVERT DATASET QUESTION
# ==========================================

def convert_problem(row):

    question = str(row.get("question") or "").strip()

    if not question:
        return None

    raw_tags = parse_list(row.get("raw_tags"))

    algorithm_tags = parse_list(row.get("tags"))

    skill_types = parse_list(row.get("skill_types"))

    if not is_dsa_problem(
            raw_tags + algorithm_tags,
            skill_types
    ):
        return None

    name = row.get("name")

    if name and str(name).strip():
        title = str(name).strip()
    else:
        title = question.splitlines()[0].strip()[:150]

    test_data = parse_json(row.get("input_output"))

    combined_tags = list(dict.fromkeys(
        str(tag)
        for tag in raw_tags + algorithm_tags + skill_types
    ))

    return {
        "externalId": make_external_id(row),
        "title": title[:500],
        "description": question,
        "difficulty": normalize_difficulty(
            row.get("difficulty")
        ),
        "tags": json.dumps(
            combined_tags,
            ensure_ascii=False
        ),
        "starterCode": str(
            row.get("starter_code") or ""
        ),
        "sampleInputOutput": json.dumps(
            test_data,
            ensure_ascii=False
        ),
        "sourceName": "TACO",
        "sourceUrl": str(
            row.get("url") or ""
        )
    }


# ==========================================
# SEND ONE BATCH
# ==========================================

def send_one_batch(batch):

    response = requests.post(
        API_URL,
        json=batch,
        timeout=180
    )

    # Print exact server error
    if response.status_code != 200:

        print("\nSERVER ERROR DETAILS")
        print("Status:", response.status_code)
        print("Response:", response.text[:3000])

        response.raise_for_status()

    result = response.json()

    imported = int(result.get("imported", 0))
    skipped = int(result.get("skipped", 0))

    print(
        f"Batch complete | "
        f"Imported: {imported} | "
        f"Skipped: {skipped}"
    )

    return imported


# ==========================================
# SEND BATCH WITH RETRY
# ==========================================

def send_batch(batch):

    if not batch:
        return 0

    try:

        return send_one_batch(batch)

    except requests.RequestException as error:

        print("\nBatch failed:", error)

        # If a large batch fails, divide it into smaller batches
        if len(batch) > 1:

            print(
                f"Retrying as smaller batches: {len(batch)} questions"
            )

            middle = len(batch) // 2

            first_half = batch[:middle]
            second_half = batch[middle:]

            imported = 0

            imported += send_batch(first_half)

            imported += send_batch(second_half)

            return imported

        # Single question failed
        print(
            "Skipping problematic question:",
            batch[0].get("externalId")
        )

        return 0


# ==========================================
# CHECK API
# ==========================================

def check_api():

    try:

        response = requests.get(
            API_URL + "/stats",
            timeout=10
        )

        response.raise_for_status()

        print("\nSpring Boot API: Connected")

        print(
            "Existing database stats:",
            response.json()
        )

        return True

    except requests.RequestException as error:

        print("\nSpring Boot API connection failed:")
        print(error)

        print("Start Spring Boot application first.")

        return False


# ==========================================
# MAIN IMPORT FUNCTION
# ==========================================

def main():

    print("=" * 55)
    print("       NEXTRACE ALGOX - DSA IMPORTER")
    print("=" * 55)

    print("Dataset:", DATASET_NAME)
    print("API:", API_URL)
    print("Maximum questions:", MAX_QUESTIONS)

    if not check_api():
        return

    # Load dataset

    print("\nLoading TACO Parquet dataset...")

    try:

        dataset = load_dataset(
            "parquet",
            data_files={
                "train": PARQUET_FILES
            },
            split="train",
            streaming=True
        )

        print("TACO dataset loaded successfully!")

    except Exception as error:

        print("\nDataset loading failed:")
        print(error)

        return

    batch = []

    imported_total = 0
    scanned = 0
    eligible = 0

    print("\nStarting DSA question import...\n")

    try:

        for row in dataset:

            if imported_total >= MAX_QUESTIONS:
                break

            scanned += 1

            problem = convert_problem(row)

            if problem is None:
                continue

            eligible += 1

            batch.append(problem)

            if len(batch) >= BATCH_SIZE:

                remaining = MAX_QUESTIONS - imported_total

                current_batch = batch[:remaining]

                imported_total += send_batch(
                    current_batch
                )

                batch.clear()

                print(
                    f"Progress | "
                    f"Scanned: {scanned} | "
                    f"Eligible: {eligible} | "
                    f"Newly imported: {imported_total}"
                )

        # Send remaining questions

        if batch and imported_total < MAX_QUESTIONS:

            remaining = MAX_QUESTIONS - imported_total

            final_batch = batch[:remaining]

            imported_total += send_batch(
                final_batch
            )

    except KeyboardInterrupt:

        print("\nImport stopped by user.")

    except Exception as error:

        print("\nImport stopped because of an error:")
        print(error)

    # ======================================
    # FINAL REPORT
    # ======================================

    print("\n" + "=" * 55)
    print("             IMPORT REPORT")
    print("=" * 55)

    print("Dataset scanned:", scanned)
    print("DSA eligible:", eligible)
    print("Newly imported:", imported_total)

    print("=" * 55)

    try:

        response = requests.get(
            API_URL + "/stats",
            timeout=10
        )

        response.raise_for_status()

        print("\nUpdated database statistics:")

        print(
            json.dumps(
                response.json(),
                indent=4
            )
        )

    except requests.RequestException as error:

        print("Could not fetch final statistics:")
        print(error)


if __name__ == "__main__":
    main()
