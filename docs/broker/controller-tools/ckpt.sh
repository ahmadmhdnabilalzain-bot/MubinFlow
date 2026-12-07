#!/bin/bash
REPO=${REPO:-$(git rev-parse --show-toplevel)}
cd $REPO/apps/web
SP=${SP:-/tmp/ckpt}; mkdir -p $SP
echo "== at $(git rev-parse --short HEAD)"
echo "== unit $(date +%H:%M)"
npx vitest run > $SP/ck-unit.log 2>&1; echo "unit_exit=$?"
grep -E "Test Files|Tests " $SP/ck-unit.log | tail -2
echo "== golden $(date +%H:%M)"
E2E_PORT=4481 node scripts/e2e-shard.mjs golden > $SP/ck-golden.log 2>&1; echo "golden_exit=$?"
echo "== broker $(date +%H:%M)"
E2E_COMPANY=broker E2E_PORT=4482 node scripts/e2e-shard.mjs broker > $SP/ck-broker.log 2>&1; echo "broker_exit=$?"
echo "== ledger $(date +%H:%M)"
E2E_PORT=4484 node scripts/e2e-shard.mjs ledger > $SP/ck-ledger.log 2>&1; echo "ledger_exit=$?"
echo "== security-controls $(date +%H:%M)"
E2E_PORT=4485 node scripts/e2e-shard.mjs security-controls > $SP/ck-sec.log 2>&1; echo "sec_exit=$?"
echo "== core $(date +%H:%M)"
E2E_PORT=4483 node scripts/e2e-shard.mjs core > $SP/ck-core.log 2>&1; echo "core_exit=$?"
echo "== done $(date +%H:%M)"
