# Skriver en delfil med alla lägen: sh prov.sh <första frö> <omgångar> <per del>
for k in $(seq 0 $(($2-1))); do for l in spel-4-normal ts-3-normal spel-4-kort ts-2-normal ts-4-normal ts-4-kort ts-2-kort ts-3-kort; do echo "$l $3 $(($1 + k * $3))"; done; done
