# data-israel-mcp

MCP (Model Context Protocol) server exposing Israeli open data tools for AI models.

Provides **25 tools** (16 data.gov.il + 9 CBS) over stdio transport, enabling any MCP-compatible AI agent to query Israeli government data.

## Data Sources

- **data.gov.il** — Israel's open data portal (CKAN API): datasets, organizations, groups, tags, resources, DataStore queries
- **CBS (הלמ"ס)** — Central Bureau of Statistics: statistical series, price indices, CPI calculations, locality dictionary

## Quick Start

```bash
# Install
npm install -g data-israel-mcp

# Or run directly
npx data-israel-mcp
```

## Usage with Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "data-israel": {
      "command": "npx",
      "args": ["data-israel-mcp"]
    }
  }
}
```

## Usage with Claude Code

Add to your `.claude/settings.json`:

```json
{
  "mcpServers": {
    "data-israel": {
      "command": "npx",
      "args": ["data-israel-mcp"]
    }
  }
}
```

## Tools

### data.gov.il (16 tools)

| Tool | Description |
|------|-------------|
| `searchDatasets` | Search datasets by query, organization, or tag |
| `listAllDatasets` | List all dataset IDs |
| `getDatasetDetails` | Full metadata for a dataset |
| `getDatasetActivity` | Dataset change history |
| `getDatasetSchema` | Metadata schema definition |
| `listOrganizations` | All publishing organizations |
| `getOrganizationDetails` | Organization metadata |
| `getOrganizationActivity` | Organization change history |
| `listGroups` | Dataset categories/groups |
| `listTags` | All tags/keywords |
| `listLicenses` | Available data licenses |
| `getStatus` | CKAN system status |
| `searchResources` | Search resource files |
| `getResourceDetails` | Resource metadata |
| `queryDatastoreResource` | Query tabular data with filters, search, pagination |
| `generateDataGovSourceUrl` | Generate portal URL for a dataset/resource |

### CBS - Central Bureau of Statistics (9 tools)

| Tool | Description |
|------|-------------|
| `browseCbsCatalog` | Browse statistical catalog hierarchy (levels 1-5) |
| `browseCbsCatalogPath` | Browse catalog by specific path |
| `getCbsSeriesData` | Get time series data points |
| `getCbsSeriesDataByPath` | Get series data for all series under a path |
| `browseCbsPriceIndices` | Browse price index catalog (CPI, housing, food) |
| `getCbsPriceData` | Get price index values over time |
| `calculateCbsPriceIndex` | Calculate inflation adjustment between dates |
| `searchCbsLocalities` | Search Israeli localities with demographics |
| `generateCbsSourceUrl` | Generate CBS source URL |

## Development

```bash
pnpm install
pnpm build
pnpm start
```

## License

MIT
