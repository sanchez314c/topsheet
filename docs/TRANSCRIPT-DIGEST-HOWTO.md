# 📖 How to Use the Transcript Digest System

## Quick Start

### Option 1: Manual Paste (Simplest)
1. Copy content from: `~/Desktop/scripts/TRANSCRIPT-DIGEST-PROMPT.md`
2. Start new Claude chat
3. Paste the prompt
4. Add your transcript content after the `---TRANSCRIPT---` marker
5. Claude will analyze and generate the topsheet
6. Copy the output and save as `[original-name]-topsheet.md`

### Option 2: Automated Script
1. Make script executable: `chmod +x ~/Desktop/scripts/digest_transcript.sh`
2. Run: `./digest_transcript.sh /path/to/your/chat-transcript.txt`
3. Output automatically saved as `chat-transcript-topsheet.md`

---

## What Gets Extracted

✅ **All major topics** discussed (chronological)
✅ **AI business ideas** and opportunities
✅ **Technical concepts** (AI and general)
✅ **Wins & breakthroughs** from the chat
✅ **Problems encountered** and lessons learned
✅ **Career development** insights and advice
✅ **Nuanced insights** that are easy to miss
✅ **Key quotes** and memorable moments
✅ **Action items** to follow up on
✅ **Tools & technologies** mentioned
✅ **Hidden gems** of unique value

---

## Examples

### From chat export:
```bash
./digest_transcript.sh ~/Downloads/claude-chat-2024-03-15.txt
# Creates: ~/Downloads/claude-chat-2024-03-15-topsheet.md
```

### From saved conversation:
```bash
./digest_transcript.sh ~/Documents/ai-learning-session.md
# Creates: ~/Documents/ai-learning-session-topsheet.md
```

---

## Tips

🔹 **Best for**: Conversations with technical learning, problem-solving, or business ideation
🔹 **Great value**: Chats where you hit breakthroughs or solved tough problems
🔹 **Career gold**: Discussions about breaking into AI, portfolio projects, skill development
🔹 **Time saver**: Quickly review old chats without re-reading everything
🔹 **Memory aid**: Extract insights you might have forgotten

---

## Troubleshooting

**Q: Script not found?**
```bash
cd ~/Desktop/scripts
chmod +x digest_transcript.sh
./digest_transcript.sh /path/to/file
```

**Q: Want to batch process multiple files?**
```bash
for file in ~/Documents/chats/*.txt; do
    ./digest_transcript.sh "$file"
done
```

**Q: Large transcript causing issues?**
- Try using Opus model: Edit script, change `sonnet` to `opus`
- Or split transcript into sections and analyze separately

---

## What This Helps With

✨ **Career Rebuilding**: Extract every insight relevant to breaking into AI
✨ **Learning Retention**: Don't lose valuable technical knowledge from past chats
✨ **Idea Mining**: Surface business ideas and opportunities discussed casually
✨ **Pattern Recognition**: See recurring themes across multiple conversations
✨ **Portfolio Building**: Identify projects and achievements to showcase
✨ **Skill Inventory**: Track what technical skills you've demonstrated or learned
