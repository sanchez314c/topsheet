# Contributing to TopSheet

Thank you for your interest in contributing to TopSheet. This is a personal portfolio project by Jason (user), but contributions and feedback are welcome.

## Development Setup

### Prerequisites

- **Node.js**: v20.x or higher (currently tested with v22.22.0)
- **npm**: v8.x or higher
- **Git**: Latest version

### Installation

```bash
# Clone the repository
git clone https://github.com/sanchez314c/transcript-topsheet.git
cd transcript-topsheet

# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Add your Claude API key to .env
# ANTHROPIC_API_KEY=your_actual_key_here

# Start development server
npm run electron:dev
```

### Development Commands

```bash
npm run dev              # Vite dev server only
npm run electron:dev     # Electron + Vite with hot reload
npm run build            # Build React app
npm run electron:build   # Package Electron app
npm run preview          # Preview production build
```

### Platform-Specific Builds

```bash
npm run build:mac        # macOS (.dmg)
npm run build:win        # Windows (.exe)
npm run build:linux      # Linux (.AppImage)
```

## Project Structure

```
transcript-topsheet/
├── electron/              # Electron main process
│   ├── main.ts           # App lifecycle
│   ├── preload.ts        # IPC bridge
│   └── ipc/              # IPC handlers
├── src/                  # React renderer
│   ├── App.tsx           # Root component
│   ├── components/       # UI components
│   ├── pages/            # Page components
│   └── styles/           # CSS/Tailwind
├── prompts/              # AI prompts
├── assets/               # Static assets
└── tests/                # Test files
```

## Code Style

- **TypeScript**: Use strict mode, enable all linting rules
- **React**: Functional components with hooks
- **Naming**: PascalCase for components, camelCase for functions/variables
- **Formatting**: 2-space indentation, semicolons required
- **Comments**: Document complex logic, avoid obvious comments

## Architecture Guidelines

### Electron IPC

- All Node.js operations must run in the main process
- Use `contextBridge` in preload.ts for secure IPC
- Never expose raw Node.js APIs to renderer

### State Management

- Use Zustand for global state
- React state for local component state
- Electron Store for persistent settings

### Security

- Never commit API keys or secrets
- Validate all user inputs
- Use context isolation in Electron
- Enable sandbox mode where possible

## Making Changes

### Workflow

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature-name`
3. Make your changes
4. Test thoroughly on your platform
5. Update CHANGELOG.md with your changes
6. Commit with descriptive messages
7. Push and create a Pull Request

### Commit Messages

Follow conventional commit format:

```
feat: Add new feature
fix: Fix bug description
docs: Update documentation
style: Format code
refactor: Refactor component
test: Add tests
chore: Update dependencies
```

### Changelog Updates

Add your changes to CHANGELOG.md under `## [Unreleased]`:

```markdown
## [Unreleased]

### Added
- New feature description

### Changed
- Changed behavior description

### Fixed
- Bug fix description
```

## Testing

- Test on all target platforms if possible (macOS, Windows, Linux)
- Verify Electron builds successfully
- Test with actual Claude API (transcript upload and processing)
- Check for console errors and warnings

## Pull Request Guidelines

- Provide clear description of changes
- Reference any related issues
- Include screenshots for UI changes
- Ensure builds pass on all platforms
- Update documentation as needed

## Reporting Issues

When reporting bugs:

- Use GitHub Issues
- Include TopSheet version
- Describe expected vs actual behavior
- Provide steps to reproduce
- Include relevant logs or screenshots
- Mention your OS and Node.js version

## Feature Requests

- Open a GitHub Issue with [Feature Request] prefix
- Describe the use case and benefit
- Explain how it fits the project scope
- Be open to discussion and refinement

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

## Questions?

- Open a GitHub Discussion for general questions
- Tag issues with `question` label
- Contact: user@topsheet.local

## Code of Conduct

- Be respectful and constructive
- Focus on the code, not the person
- Welcome newcomers and help them learn
- Assume good intentions

---

**Thank you for contributing to TopSheet!**
