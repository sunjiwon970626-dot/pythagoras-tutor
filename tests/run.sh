#!/usr/bin/env bash
# 테스트 페이지를 Edge 헤드리스로 열어 결과를 출력합니다. 실패가 있으면 종료 코드 1.
# (Git Bash에서는 Edge 출력이 잡히지 않아 PowerShell을 거쳐 실행합니다)
dir=$(cd "$(dirname "$0")" && pwd -W)
dom=$(powershell.exe -NoProfile -Command "[Console]::OutputEncoding = [Text.Encoding]::UTF8; & 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe' --headless=new --disable-gpu --no-first-run --user-data-dir=\"\$env:TEMP\pythagoras-edge\" --virtual-time-budget=5000 --dump-dom 'file:///$dir/index.html' 2>\$null | Out-String")

echo "$dom" | grep -o '<li class="fail">[^<]*' | sed 's/<li class="fail">/  /'
summary=$(echo "$dom" | grep -o '<p id="summary"[^>]*>[^<]*' | sed 's/.*>//')
echo "${summary:-결과 없음 (페이지 실행 실패)}"
echo "$dom" | grep -q 'data-fails="0"'
