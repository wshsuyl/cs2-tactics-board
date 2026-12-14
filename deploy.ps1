$ErrorActionPreference = 'Stop'

# 刷新 PATH，确保能找到新安装的 gh
$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')
Set-Location 'C:\Users\wshsu\WorkBuddy\2026-12-14-10-53-38\cs2-tactics-board'

# 检查登录状态
gh auth status 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) {
  Write-Host '尚未登录 GitHub，请先运行: gh auth login'
  exit 1
}

$user = (gh api user --jq .login).Trim()
$repo = 'cs2-tactics-board'

# 提交本地文件（用临时身份，不改动全局 git 配置）
git add .
git -c user.name="$user" -c user.email="$user@users.noreply.github.com" commit -m "CS2 tactics board" 2>$null | Out-Null

# 建公开仓库 + 关联远程 + 推送
gh repo create "$repo" --public --source=. --remote=origin --push

# 开启 GitHub Pages（main 分支根目录）
$body = @{ build_type = 'legacy'; source = @{ branch = 'main'; path = '/' } } | ConvertTo-Json -Compress
$body | gh api -X POST "repos/$user/$repo/pages" --input - | Out-Null

Write-Host "Done: https://$user.github.io/$repo/"
