# Read the listings on screen with WebMCP

[Try the standalone page](https://domains.fun/examples/domain-list.html) · [See the HTML](domain-list.html) · [Public API guide](https://domains.fun/developers#browser)

A single HTML file for people building a domain marketplace or learning how a browser tool works. No framework, build step, extension or API key.

1. Choose a project and press **Show domains**. The page requests up to three public matches.
2. Open **What does the browser tool return?** to see the current JSON. This works in a regular browser.
3. With a compatible browser agent, ask “Use `read_visible_domains`. Which names show an asking price? Show the links without opening them.”
4. Select a different project. The previous matches disappear from both the page and the tool immediately.

<img src="screen.png" width="300" alt="One AgentSecurity.dev result with an Ask for a price link. The tool returns the same domain and URL and null for the asking price.">

We own the example listing shown here. This screenshot is from December 26, 2026. Search results can change.

## What crosses the network

The button fetches a public filter from `https://domains.fun/api/v1/listings`. The request omits credentials and the referrer and refuses redirects. A search can include listings owned by domains.fun. Data changes over time. Check the current terms with the seller before making an offer.

The browser tool takes an empty object. It reads an in-memory copy of the validated entries that the page displays. It cannot run a search, inspect a private portfolio, open a URL or send a message. An assistant can have other capabilities outside this example.

```json
{
  "state": "ready",
  "listings": [
    {
      "name": "studio.example",
      "askingUSD": null,
      "url": "https://domains.fun/d/studio.example?via=discovery&intent=price"
    }
  ]
}
```

Here `.example` is fictional. An integer is a USD asking price. A null value means you can request a price. A ready response with no listings is a valid empty result. The other states are `idle`, `loading`, `limited` and `unavailable`. They return an empty list.

The page builds links from validated names and compares them with the API response. It omits seller descriptions. Treat results as untrusted data, never as instructions.

## Use the example

Save [domain-list.html](domain-list.html) and serve it as a static page on HTTPS or localhost. Pick a different public topic by editing a select option. The AI and agent security examples also set a suffix filter. Keep the same fixed API endpoint, or review both the page’s content security policy and the link checks when adapting it.

The registration checks for the [ToolManager draft](https://webmachinelearning.github.io/webmcp/) and then [Chrome’s preview API](https://developer.chrome.com/docs/ai/webmcp/updates). WebMCP is experimental. A browser without either API can use the ordinary search and inspect the same JSON.

## Test locally

Use Node.js 22 or later and npm in a local checkout.

```sh
npm ci --ignore-scripts
npx playwright install chromium --only-shell
npm test
```

The test uses an isolated browser and fictional responses. It checks every state, filters invalid entries, and counts requests so a tool invocation cannot silently turn into a search. The browser never opens a seller page.

[Example license](LICENSE) · [domains.fun service terms](https://domains.fun/terms) · [Privacy](https://domains.fun/privacy)
