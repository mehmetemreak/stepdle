[CmdletBinding()]
param(
    [ValidateSet('review', 'design')]
    [string]$Mode = 'review',

    [Parameter(Mandatory = $true)]
    [string]$Task,

    [string]$DiffRef = '',

    [string[]]$Files = @(),

    [ValidateSet('low', 'medium', 'high')]
    [string]$Effort = 'medium',

    [string]$Model = 'sonnet',

    [switch]$IncludeHandoff
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$modeInstructions = if ($Mode -eq 'review') {
    @'
Mode: REVIEW. Output ONLY these 3 concise sections (no intro, no filler):
### 1. Missing Tests / Edge Cases
### 2. UX / Frontend Friction
### 3. Top 3 Priority Fixes
(For each fix: P1-P3, defect, file:line, smallest acceptable fix, and "Done when" criterion.)
'@
} else {
    @'
Mode: DESIGN. Apply your local skills (`craft`, `ux-heuristics-review`, `accessibility`) as relevant.
Output concise, concrete specs only: layout/hierarchy, exact CSS token/rule changes, ARIA/keyboard behavior, and microcopy. Never dump full replacement files.
'@
}

$sections = New-Object System.Collections.Generic.List[string]
$sections.Add('Follow CLAUDE.md. You are strictly read-only (never propose writing files yourself). Skip docs/ and full-file scans unless required by the task. Keep output terse.')
$sections.Add($modeInstructions)
$sections.Add("Task:`n$Task")

if ($Files.Count -gt 0) {
    $fileList = ($Files | ForEach-Object { "- $_" }) -join "`n"
    $sections.Add("Target files / line hints:`n$fileList")
}

if ($IncludeHandoff) {
    $handoffPath = Join-Path (Get-Location) 'HANDOFF.md'
    if (Test-Path $handoffPath) {
        $handoffContent = Get-Content -Path $handoffPath -Raw -Encoding UTF8
        $sections.Add("HANDOFF.md:`n$handoffContent")
    } else {
        $sections.Add("HANDOFF.md: (not found)")
    }
}

if ($DiffRef -ne '') {
    $diffArgs = switch ($DiffRef) {
        'working' { @('diff') }
        'staged'  { @('diff', '--cached') }
        default   { @('diff', $DiffRef) }
    }
    $diffArgs = @($diffArgs)
    $prevErrPref = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    $rawDiff = & git @diffArgs 2>$null
    $ErrorActionPreference = $prevErrPref
    $diffText = if ($rawDiff) { ($rawDiff | Out-String).TrimEnd() } else { '' }
    if ($diffText -eq '') {
        $diffText = '(no diff)'
    }
    $sections.Add("Diff ($DiffRef):`n``````diff`n$diffText`n``````")
}

$prompt = $sections -join "`n`n"

$prompt | & claude -p `
    --permission-mode plan `
    --permission-prompts none `
    --disallowedTools "Edit,Write,NotebookEdit,Bash,PowerShell" `
    --no-session-persistence `
    --model $Model `
    --effort $Effort

exit $LASTEXITCODE
