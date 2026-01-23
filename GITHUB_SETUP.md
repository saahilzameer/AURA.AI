# Developer Setup & Contribution Guide

Welcome to the **MindEase / AURA .AI** engineering team! 🚀
This guide is designed to get you up and running with our **Agentic Wellness Platform** in under 10 minutes.

---

## 1. Environment Prerequisites

Before compiling the code, ensure your local environment meets these requirements:

*   **Node.js**: v18.0.0 or higher.
*   **npm**: v9.0.0 or higher.
*   **Python**: v3.10+ (Required for Vector DB & AI Backend).
*   **Git**: Latest version.
*   **IDE**: We recommend **VS Code** with the following extensions:
    *   *ES7+ React/Redux/React-Native snippets*
    *   *Python*
    *   *Tailwind CSS IntelliSense*
    *   *Prettier*

---

## 2. Cloning & Initialization

Open your terminal and follow these steps:

```bash
# 1. Clone the repository
git clone https://github.com/saahilzameer/MindEase-AI.git

# 2. Navigate to project root
cd MindEase-AI

# 3. Install Frontend Dependencies
npm install
```

---

## 3. Branching Strategy (Git Flow)

We maintain a clean and structured history using a simplified **Git Flow**.

*   `main`: **Production Ready**. Do not push directly here.
*   `develop`: **Staging**. All feature branches merge here first.
*   `feature/*`: New capabilities (e.g., `feature/voice-synthesis`).
*   `fix/*`: Bug repairs (e.g., `fix/memory-leak`).
*   `hotfix/*`: Urgent prod fixes.

### How to Start Working
1.  **Pull latest changes**:
    ```bash
    git checkout develop
    git pull origin develop
    ```
2.  **Create your branch**:
    ```bash
    git checkout -b feature/my-new-feature
    ```

---

## 4. Commit Message Convention

 We strictly adhere to **Semantic Commit Messages**. This allows us to auto-generate changelogs.

| Type | Description | Example |
| :--- | :--- | :--- |
| `feat` | A new feature | `feat: add chromaDB vector store connection` |
| `fix` | A bug fix | `fix: resolve race condition in voice agent` |
| `docs` | Documentation | `docs: update API endpoints in README` |
| `style` | Formatting only | `style: fix indentation in navbar` |
| `refactor` | No logic change | `refactor: simplify emotion scoring algo` |
| `chore` | Maintenance | `chore: update npm dependencies` |

---

## 5. Development Workflow

### Frontend Only (UI Development)
If you are only working on the interface:
```bash
npm run dev
```

### Full Stack (UI + AI Backend)
To test the full agentic loop (Voice -> Vector DB -> LLM):
1.  **Terminal 1 (Frontend)**:
    ```bash
    npm run dev
    ```
2.  **Terminal 2 (Backend)**:
    ```bash
    cd backend
    python main.py
    ```

---

## 6. Pull Request (PR) Checklist

Before submitting a PR:
- [ ] Code compiles without errors.
- [ ] No console logs left in production code (`console.log`).
- [ ] formatted with Prettier.
- [ ] Commit messages follow the convention above.

---

*Happy Coding! Let's build the future of wellness.* 🧘‍♂️
