Pipeline used to make data-src/theories/pool.jsonl (run from a work folder; paths inside are relative to it).
1. scan2.py reads the wikimedia/wikipedia parquet shards over HTTP ranges (one at a time, nothing stored but matching articles) with pq.py, a small Parquet reader.
2. subj.py / gate2.py / build1.py rank and gate subjects; extracts go to ext_in/*.json.
3. Claims were written from each extract by Claude Sonnet subagents (ext_out/*.jsonl); merge.py checks every claim against its extract (names, numbers, new words); finalize.py drops read-out entries (drops.txt), near-duplicates and ranks.
4. node scripts/theories/build.mjs packs the pool.
