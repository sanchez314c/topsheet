#!/bin/bash
# Chat Transcript Digester - Extract insights and create topsheet
# Usage: ./digest_transcript.sh <path_to_transcript>

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROMPT_FILE="$SCRIPT_DIR/transcript-digest-prompt.md"

if [ $# -eq 0 ]; then
    echo "Usage: $0 <path_to_transcript_file>"
    echo ""
    echo "This script analyzes chat transcripts and creates comprehensive topsheets"
    echo "extracting ideas, insights, technical wins, and career development value."
    exit 1
fi

TRANSCRIPT_FILE="$1"
OUTPUT_FILE="${TRANSCRIPT_FILE%.*}-topsheet.md"

# Validation
if [ ! -f "$TRANSCRIPT_FILE" ]; then
    echo "❌ Error: Transcript file not found: $TRANSCRIPT_FILE"
    exit 1
fi

if [ ! -f "$PROMPT_FILE" ]; then
    echo "❌ Error: Prompt template not found: $PROMPT_FILE"
    echo "Make sure transcript-digest-prompt.md is in the same directory as this script."
    exit 1
fi

# Display info
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📚 CHAT TRANSCRIPT DIGESTER"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🔍 Transcript: $TRANSCRIPT_FILE"
echo "📝 Output: $OUTPUT_FILE"
echo "🤖 Model: Claude Sonnet"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "⏳ Processing... (this may take a minute for large transcripts)"
echo ""

# Combine prompt and transcript, send to Claude
{
    cat "$PROMPT_FILE"
    echo ""
    echo "---"
    echo ""
    cat "$TRANSCRIPT_FILE"
} | claude --model sonnet --dangerously-skip-permissions --print > "$OUTPUT_FILE"

# Check if successful
if [ $? -eq 0 ]; then
    echo "✅ Digest complete!"
    echo "📄 Topsheet saved to: $OUTPUT_FILE"
    echo ""
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo "📋 PREVIEW (first 30 lines):"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    head -n 30 "$OUTPUT_FILE"
    echo ""
    echo "... (see full file for complete analysis)"
else
    echo "❌ Error: Claude processing failed"
    exit 1
fi
