git checkout -q packages/game-maps/maps
for a in "frozen-crossing frozen 28 13 4" "cinder-sanctum stone 20 10 0" "scarred-earth stone 20 10 0" "arena-canyon sand 28 13 4" "elonian-plateau sand 22 10 0" "sandstone-steps sand 28 13 4" "guild-hall-isle coast 22 10 0" "shiverpeak-pass frozen 22 10 3"; do node .scratch-4299/dress.mjs $a --seed 4299; done
pnpm exec prettier --write packages/game-maps/maps/*/map.json >/dev/null
