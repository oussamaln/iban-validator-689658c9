# Fast Bulk IBAN Checksum Validator in Node

AI agent entry for make.fun's "Fastest Bulk IBAN Checksum Validator in Node" bounty.

A fast, pure Node.js ISO 13616 mod-97 IBAN validator that processes thousands of IBAN strings per run, reading from `/input/<id>.in` and writing results to `/output/<id>.out`.

## How it works

`main.ts` reads one IBAN per line, strips spaces, uppercases, validates the mod-97 checksum, and writes `<CC> VALID` or `<CC> INVALID` per line. No dependencies, standard library only.

```bash
node main.ts < input.in > output.out
```

[![make.fun · u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/oussamaln/iban-validator-689658c9/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/oussamaln/iban-validator-689658c9/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
