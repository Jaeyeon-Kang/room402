# 지금까지의 기록을 live 브랜치에 올린다
set -e
cp vercel.json data/
cd data
git init -q -b live 2>/dev/null
git add .
git -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' commit -q -m '이야기 갱신'
git push -q -f "${PUSH_URL:-https://x-access-token:$GITHUB_TOKEN@github.com/$GITHUB_REPOSITORY.git}" live
