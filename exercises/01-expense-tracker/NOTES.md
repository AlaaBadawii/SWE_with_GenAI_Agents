# Expense tracker learning notes

I used Antigravity with Gemini Neon Medium to build the app and all three export versions and Codex to review it. Both sessions used the same expense tracker, so I can compare how my approach changed.

## Session 1 — Building an app with a big prompt

[Original application prompt](#expense-tracker)

I practiced directing the work by describing the outcome, giving the agent room to implement it, and checking the result. Delegating implementation freed me to focus on what the app should do and how I would know it worked.

The original app (`c164e48`) passed lint, type checking, and a production build. A separate code review caught something those checks missed. Loading sample data could replace my expenses without asking.

### What I’ll change next time

I’ll include important design constraints in the initial prompt. For example, “Keep expenses in the browser. Before replacing existing records with sample data, ask for confirmation. Verify that cancelling preserves the records after a refresh.”

## Session 2 — Comparing three export designs

I checked all three versions. Each serves a different purpose, so I have no single favorite. I’d choose based on what the person exporting expenses needs.

| Prompt | Branch | When I’d use it |
| --- | --- | --- |
| [V1 · Simplicity](#simple-export) | `feature-data-export-v1` | I want a CSV of all expenses in one click. |
| [V2 · Detail](#advanced-export) | `feature-data-export-v2` | I want to filter records, preview them, and choose CSV, JSON, or PDF. |
| [V3 · Cloud](#cloud-export) | `feature-data-export-v3` | I want to explore how sharing, scheduling, and cloud sync could work. |

All three branches started at `c164e48`. My first prompt already requested CSV export, and the original app included it. For V2 and V3, “original branch” meant the app before the three experiments, even though my prompts assumed it had no export feature.

The V3 prompt explicitly requested simulated email and integration mockups. It left sharing open to interpretation. The app records “delivered” locally and draws a QR-like image that doesn’t encode the link. Next time I’ll specify which actions must work end to end and ask for visible demo labels.

### What I’ll try next time

I could combine V1’s quick download with V2’s preview and V3’s report templates. The course suggested trying five to seven versions on a larger project. Given my token budget, I’ll add another version when I have a distinct question it could answer.

## Original prompts

### Expense tracker

```text
I want you to create a modern, professional NextJS expense tracking application. Here's my vision:

APPLICATION OVERVIEW:
Build a complete expense tracking web app that helps users manage their personal finances. The app should feel modern, intuitive, and professional.

CORE FEATURES:
- Add expenses with date, amount, category, and description
- View expenses in a clean, organized list
- Filter expenses by date range and category
- Dashboard with spending summaries and basic analytics
- Categories: Food, Transportation, Entertainment, Shopping, Bills, Other
- Data persistence using localStorage for this demo

TECHNICAL REQUIREMENTS:
- NextJS 14 with App Router
- TypeScript for type safety
- Tailwind CSS for styling with a modern, clean design
- Responsive design that works on desktop and mobile
- Use React hooks for state management
- Form validation for expense inputs
- Date picker for expense dates
- Currency formatting for amounts

DESIGN REQUIREMENTS:
- Clean, modern interface with a professional color scheme
- Intuitive navigation and user experience
- Visual feedback for user actions
- Loading states and error handling
- Mobile-responsive design

SPECIFIC FUNCTIONALITY:
- Expense form with validation
- Expense list with search and filter capabilities
- Summary cards showing total spending, monthly spending, top categories
- Basic charts or visual representations of spending patterns
- Export functionality (at least CSV)
- Delete and edit existing expenses

Please create this as a complete, production-ready application. Set up the project structure, implement all features, and make sure everything works together seamlessly. Focus on creating something that looks professional and that I could actually use to track my expenses.

When you're done, provide instructions on how to run the application and test all features.
```

### Simple export

```text
I want to add data export functionality to my expense tracker. For this first version, implement a SIMPLE approach.

VERSION CONTROL:
- Before you start, create a new branch called "feature-data-export-v1"
- Make all your changes in this branch
- Commit your changes when complete

VERSION 1 REQUIREMENTS:
- Add an "Export Data" button to the main dashboard
- When clicked, export all expenses as a CSV file
- Include columns: Date, Category, Amount, Description
- Use a simple, straightforward implementation
- Keep the UI minimal - just a button that triggers the download

IMPLEMENTATION APPROACH:
Focus on simplicity and getting it working quickly. Don't overthink the user experience - just make it functional. Use standard browser APIs for file download.

PROCESS:
1. Create and checkout the new branch "feature-data-export-v1"
2. Implement the CSV export functionality
3. Add the export button to the dashboard
4. Test that it works correctly
5. Commit your changes with a descriptive message

Remember: This is Version 1 of 3 - keep it simple and functional.
```

### Advanced export

```text
Excellent work on Version 1! Now I want you to implement the SAME data export feature in a completely different way.

VERSION CONTROL:
- Switch back to the original branch (before any export functionality)
- Create a new branch called "feature-data-export-v2"
- This should be a completely fresh implementation

VERSION 2 REQUIREMENTS:
Implement an ADVANCED export system with these features:
- Export modal/dialog with multiple options
- Multiple export formats: CSV, JSON, and PDF
- Date range filtering for exports (start date, end date)
- Category filtering for exports (select specific categories)
- Preview of data before export (show table of what will be exported)
- Custom filename input field
- Export summary showing how many records will be exported
- Loading states during export process

IMPLEMENTATION APPROACH:
This version should feel like a professional business application export feature. Think about what a power user would want - lots of control and options. Use a modal or drawer interface, not just a simple button.

Make this implementation completely different from Version 1:
- Different UI components and patterns
- Different user experience flow
- More sophisticated code architecture
- Professional polish and attention to detail

PROCESS:
1. Switch back to original branch
2. Create and checkout: git checkout -b feature-data-export-v2
3. Implement the advanced export system
4. Test all the functionality thoroughly
5. Commit your changes

Show me what's possible with a more sophisticated approach. Be creative!
```

### Cloud export

```text
Great work on Version 2! Now let's try a third completely different approach to the same export feature.

VERSION CONTROL:
- Switch back to the original branch (clean state, no export features)
- Create branch "feature-data-export-v3"

VERSION 3 REQUIREMENTS:
Implement a CLOUD-INTEGRATED export system with these features:
- Email export functionality (simulated - show UI flow)
- Google Sheets integration mockup (show what the flow would look like)
- Automatic backup scheduling options (UI for setting up recurring exports)
- Export history tracking (show previous exports with timestamps)
- Sharing capabilities - generate shareable links or QR codes
- Export templates (different formats for different purposes: "Tax Report", "Monthly Summary", "Category Analysis")
- Integration mockups with popular tools (Dropbox, OneDrive, etc.)
- Cloud storage options and sync status indicators

IMPLEMENTATION APPROACH:
Think like a modern SaaS application - focus on connectivity, sharing, and integration with other services. Even if we're simulating some integrations, make the UI and user flow feel like a real cloud service.

This should feel completely different from both Version 1 (simple) and Version 2 (advanced local):
- Modern cloud service aesthetic
- Focus on sharing and collaboration
- Integration-first mindset
- Background processing concepts
- Service connectivity themes

Be creative and surprise me with innovative features around data export, sharing, and cloud integration that I might not have thought of!

PROCESS:
1. Switch to the original branch
2. Create and checkout: git checkout -b feature-data-export-v3
3. Implement the cloud-integrated export system
4. Make it feel modern, connected, and innovative
5. Commit your changes

Think big picture - how would a company like Notion or Airtable approach this feature?
```
