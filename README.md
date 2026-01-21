# FarmSales MVP

A web-based MVP for farmers to manage sales campaigns and orders with an AI assistant.

## Features

- 🌾 **Campaign Builder** - Chat with an AI assistant to create sales campaigns
- 📦 **Orders Dashboard** - View, manage, and track all orders
- 🧪 **Test Orders** - Simulate incoming orders for demo purposes
- 📱 **Mobile-First** - Designed for farmers on the go

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Get an OpenRouter API Key
Visit [openrouter.ai/keys](https://openrouter.ai/keys) to get your API key.

### 3. Run the app
```bash
npm run dev
```

### 4. Add your API key
Click the ⚙️ settings button in the header and paste your OpenRouter API key.

## Usage

### Creating a Campaign

1. Go to the **Campaigns** tab
2. Chat with the AI assistant about what you want to sell
3. The assistant will help you fill in:
   - Product name
   - Price per unit
   - Unit of measurement
   - Available quantity (optional)
   - Order deadline (optional)
4. Say "confirm" when ready to finalize

### Managing Orders

1. Go to the **Orders** tab
2. Click "**+ Add Test Order**" to simulate customer orders
3. Use "**Mark Done**" when an order is fulfilled
4. Use "**Delete**" to remove orders (with confirmation)

## Tech Stack

- React + Vite
- OpenRouter LLM API (OpenAI-compatible)
- In-memory state (no database)
- Vanilla CSS (mobile-first)

## Project Structure

```
src/
├── state/appState.js      # In-memory state management
├── api/openrouter.js      # OpenRouter API client
├── agent/campaignAgent.js # AI agent logic
├── components/
│   ├── CampaignBuilder.jsx/.css
│   ├── OrdersDashboard.jsx/.css
│   └── TestOrderModal.jsx/.css
├── App.jsx/.css           # Main app
└── main.jsx               # Entry point
```

## Data Models

### Campaign
```js
{
  id: string,
  product_name: string,
  price: number,
  unit: string,
  available_quantity: number | null,
  order_deadline: string | null,
  status: "draft" | "confirmed"
}
```

### Order
```js
{
  id: string,
  campaign_id: string,
  customer_name: string,
  quantity: number,
  unit: string,
  status: "pending" | "done"
}
```

## License

MIT
