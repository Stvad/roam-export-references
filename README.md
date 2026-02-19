# Export with References

Export a Roam page or block — along with all its backlinks — to your clipboard in markdown format.

For each backlink, the referencing block and all its children are included, grouped by source page.

## Usage

### Commands

The extension registers three entry points:

| Trigger | Command | Behavior |
|---------|---------|----------|
| Command palette | **Export with References** | Exports the focused block (if cursor is in a block) or the current page (if no block is focused) |
| Command palette | **Export Page with References** | Always exports the entire current page, regardless of which block is focused |
| Block context menu | **Export with References** | Right-click a block bullet → exports that specific block |

### From the Command Palette

1. Navigate to a page, or focus on a block
2. Open the command palette (`Cmd/Ctrl + P`)
3. Search for **Export with References** or **Export Page with References**
4. The markdown is copied to your clipboard

### From the Context Menu

1. Right-click on a block's bullet point
2. Select **Export with References**
3. The block content and its backlinks are copied to your clipboard

## Output Format

The exported markdown looks like this:

```markdown
# Page Title

- first block on the page
  - nested child block
- second block

## Backlinks

### [[Source Page A]]

- block that references the exported page
  - child of the referencing block
  - another child

### [[Source Page B]]

- another referencing block
```

- `[[page references]]` are preserved as-is
- If there are no backlinks, the "Backlinks" section is omitted
- Children of each backlink block are included with proper indentation

## Installation

Search for **Export with References** in the [Roam Depot](https://roamresearch.com/#/app/roamjs/page/rmGPdf3tS) marketplace and click install.
