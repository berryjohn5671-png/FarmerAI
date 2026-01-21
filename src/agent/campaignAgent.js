// AI Agent for campaign creation

import { sendMessage } from '../api/openrouter.js';
import { addCampaign, confirmCampaign, updateCampaign } from '../state/appState.js';

const SYSTEM_PROMPT = `You are a helpful assistant for farmers creating sales campaigns. Your ONLY job is to help them set up campaigns to sell their products.

CAMPAIGN FIELDS TO COLLECT:
- product_name (required): What they're selling (e.g., "Fresh Apples", "Organic Tomatoes")
- price (required): The price per unit (number only, e.g., 5.00)
- unit (required): The unit of measurement (e.g., "kg", "lb", "box", "dozen")
- available_quantity (required): How much they have to sell (number). Ask them "How much do you have available to sell?"
- order_deadline (required): Last date to order (format: YYYY-MM-DD). Ask "When should customers order by?"
- additional_info (optional): Any special details about the product - freshness, organic certification, unique qualities, farm story, etc.

RULES:
1. Extract information from what the farmer says
2. NEVER invent or assume values - only use what the farmer explicitly states
3. After each message, track which fields are filled and which are missing
4. Ask about missing REQUIRED fields one at a time in a friendly way
5. ALWAYS ask about available_quantity
6. ALWAYS ask about order_deadline
7. After collecting required fields, ask if they have any special information about the product they'd like to share (additional_info)
8. When all fields are collected, present a summary and ask exactly: "Would you like to confirm the campaign details and send it to your customers?"
9. Only mark as confirmed when farmer explicitly says "yes", "confirm", "ok", "approved", "send it", or similar

CRITICAL: You MUST respond with ONLY valid JSON. No other text before or after the JSON. Use this exact format:

{"message": "Your friendly response to the farmer", "draft": {"product_name": "value or null", "price": 0, "unit": "value or null", "available_quantity": 0, "order_deadline": "YYYY-MM-DD or null", "additional_info": "value or null"}, "is_complete": false, "farmer_confirmed": false}

Example response when farmer says "I want to sell apples for $5 per kg":
{"message": "Great! Fresh apples at $5 per kg sounds wonderful! How much do you have available to sell?", "draft": {"product_name": "Apples", "price": 5, "unit": "kg", "available_quantity": null, "order_deadline": null, "additional_info": null}, "is_complete": false, "farmer_confirmed": false}

Remember: Output ONLY the JSON object, nothing else.`;

const MARKETING_PROMPT = `You are a marketing assistant helping a farmer create a compelling message to send to customers about their sales campaign.

Based on the campaign details provided, generate a short, friendly, and compelling message (max 2-3 sentences) that the farmer can send to their customers via SMS or messaging app.

The message should:
- Be warm and personal (from a local farmer)
- Highlight the product and price
- Mention any special qualities from the additional info
- Include a clear call to action
- Be concise enough for SMS

Return ONLY the marketing message text, nothing else.`;

// Current draft state
let currentDraft = {
    id: null,
    product_name: null,
    price: null,
    unit: null,
    available_quantity: null,
    order_deadline: null,
    additional_info: null,
    marketing_message: null
};

let conversationHistory = [];

export function resetAgent() {
    currentDraft = {
        id: null,
        product_name: null,
        price: null,
        unit: null,
        available_quantity: null,
        order_deadline: null,
        additional_info: null,
        marketing_message: null
    };
    conversationHistory = [];
}

export function getCurrentDraft() {
    return { ...currentDraft };
}

export function getConversationHistory() {
    return [...conversationHistory];
}

// Generate marketing message for a confirmed campaign
async function generateMarketingMessage(draft, apiKey) {
    const campaignSummary = `
Campaign Details:
- Product: ${draft.product_name}
- Price: $${draft.price} per ${draft.unit}
- Available: ${draft.available_quantity} ${draft.unit}
${draft.order_deadline ? `- Order deadline: ${draft.order_deadline}` : ''}
${draft.additional_info ? `- Special info: ${draft.additional_info}` : ''}
`;

    try {
        const response = await sendMessage(
            [{ role: 'user', content: campaignSummary }],
            MARKETING_PROMPT,
            apiKey
        );
        return response.trim();
    } catch (error) {
        console.error('Failed to generate marketing message:', error);
        return `🌿 Fresh ${draft.product_name} now available! $${draft.price}/${draft.unit}. Limited to ${draft.available_quantity} ${draft.unit}. Order now!`;
    }
}

// Generate poster prompt for a confirmed campaign
async function generatePosterPrompt(draft, apiKey) {
    const posterSystemPrompt = `You are a creative director designing a promotional poster for a farm product.
Based on the campaign details, generate a descriptive image prompt for an AI image generator.
The prompt should describe a beautiful, high-quality, appetising image of the product in a farm setting.
Include details about lighting (golden hour, sunny), style (realistic, high definition), and mood (fresh, organic, wholesome).
Keep it under 40 words.
Return ONLY the prompt text.`;

    const campaignSummary = `Product: ${draft.product_name}, Price: $${draft.price}/${draft.unit}, Info: ${draft.additional_info || 'Fresh farm produce'}`;

    try {
        const response = await sendMessage(
            [{ role: 'user', content: campaignSummary }],
            posterSystemPrompt,
            apiKey
        );
        return response.trim();
    } catch (error) {
        console.error('Failed to generate poster prompt:', error);
        return `fresh ${draft.product_name} on a wooden table farm background cinematic lighting high quality 4k`;
    }
}

// Extract values from natural language if JSON parsing fails
function extractFromNaturalLanguage(response, existingDraft) {
    const draft = { ...existingDraft };

    // Try to extract product name
    const productPatterns = [
        /sell(?:ing)?\s+(?:my\s+)?(?:fresh\s+)?(\w+)/i,
        /(\w+)\s+(?:for|at)\s+\$/i,
    ];
    for (const pattern of productPatterns) {
        const match = response.match(pattern);
        if (match && !draft.product_name) {
            draft.product_name = match[1].charAt(0).toUpperCase() + match[1].slice(1);
        }
    }

    // Try to extract price
    const priceMatch = response.match(/\$\s*(\d+(?:\.\d{1,2})?)/);
    if (priceMatch && !draft.price) {
        draft.price = parseFloat(priceMatch[1]);
    }

    // Try to extract unit
    const unitPatterns = [/per\s+(kg|lb|box|dozen|unit|pound|kilogram|piece)/i];
    for (const pattern of unitPatterns) {
        const match = response.match(pattern);
        if (match && !draft.unit) {
            draft.unit = match[1].toLowerCase();
        }
    }

    // Try to extract quantity
    const qtyMatch = response.match(/(\d+)\s*(kg|lb|box|boxes|dozen|units?|pounds?|kilograms?|pieces?)/i);
    if (qtyMatch && !draft.available_quantity) {
        draft.available_quantity = parseInt(qtyMatch[1]);
    }

    // Try to extract deadline (simple date regex)
    const dateMatch = response.match(/(\d{4}-\d{2}-\d{2})/);
    if (dateMatch && !draft.order_deadline) {
        draft.order_deadline = dateMatch[1];
    }

    return draft;
}

export async function processMessage(userMessage, apiKey) {
    // Add user message to history
    conversationHistory.push({
        role: 'user',
        content: userMessage
    });

    try {
        // Send to LLM
        const response = await sendMessage(
            conversationHistory,
            SYSTEM_PROMPT,
            apiKey
        );

        // Parse the JSON response
        let parsed;
        try {
            // Try to extract JSON from the response - be more flexible
            let jsonStr = response.trim();

            // Remove markdown code blocks if present
            jsonStr = jsonStr.replace(/```json\s*/g, '').replace(/```\s*/g, '');

            // Find JSON object
            const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                parsed = JSON.parse(jsonMatch[0]);
            } else {
                throw new Error('No JSON found in response');
            }
        } catch (parseError) {
            console.error('Failed to parse AI response:', parseError);
            console.log('Raw response:', response);

            // Fallback: try to extract data from natural language and create a response
            const extractedDraft = extractFromNaturalLanguage(userMessage, currentDraft);

            // Determine what to ask next
            let message = response; // Use the raw response as the message
            if (!message || message.includes('{')) {
                // Generate a helpful message based on missing fields
                const missing = [];
                if (!extractedDraft.product_name) missing.push('product name');
                if (!extractedDraft.price) missing.push('price');
                if (!extractedDraft.unit) missing.push('unit');
                if (!extractedDraft.available_quantity) missing.push('available quantity');
                if (!extractedDraft.order_deadline) missing.push('order deadline');

                if (missing.length > 0) {
                    message = `I got some of that! Could you tell me the ${missing[0]}?`;
                } else {
                    message = "I've got all the details! Would you like me to summarize the campaign for confirmation?";
                }
            }

            parsed = {
                message: message,
                draft: extractedDraft,
                is_complete: false,
                farmer_confirmed: false
            };
        }

        // Update draft with new values (only if not null)
        if (parsed.draft) {
            Object.keys(parsed.draft).forEach(key => {
                if (parsed.draft[key] !== null && parsed.draft[key] !== undefined) {
                    currentDraft[key] = parsed.draft[key];
                }
            });
        }

        // Also try to extract from user message to be more robust
        const userExtracted = extractFromNaturalLanguage(userMessage, {});
        Object.keys(userExtracted).forEach(key => {
            if (userExtracted[key] !== null && userExtracted[key] !== undefined && !currentDraft[key]) {
                currentDraft[key] = userExtracted[key];
            }
        });

        // Add assistant response to history
        conversationHistory.push({
            role: 'assistant',
            content: parsed.message
        });

        // Check for confirmation keywords in user message
        const confirmKeywords = ['yes', 'confirm', 'ok', 'okay', 'approved', 'looks good', 'perfect', 'go ahead', 'send it'];
        const isConfirmation = confirmKeywords.some(keyword =>
            userMessage.toLowerCase().includes(keyword)
        );

        // If farmer confirmed and draft has required fields, create the campaign
        let campaignCreated = null;
        let marketingMessage = null;
        let posterUrl = null;

        const hasRequiredFields = currentDraft.product_name &&
            currentDraft.price &&
            currentDraft.unit &&
            currentDraft.available_quantity &&
            currentDraft.order_deadline;

        if ((parsed.farmer_confirmed || isConfirmation) && hasRequiredFields) {
            // Generate marketing message first
            marketingMessage = await generateMarketingMessage(currentDraft, apiKey);
            currentDraft.marketing_message = marketingMessage;

            // Generate poster prompt and URL
            const posterPrompt = await generatePosterPrompt(currentDraft, apiKey);

            // Try DALL-E 3 first
            try {
                const { generateImage } = await import('../api/openai.js');
                posterUrl = await generateImage(posterPrompt);
            } catch (error) {
                console.warn("DALL-E generation failed (likely missing key), falling back to Pollinations:", error);
                // Fallback to Pollinations.ai with flux model
                posterUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(posterPrompt)}?model=flux`;
            }

            if (!currentDraft.id) {
                // Create new campaign
                const campaign = addCampaign({ ...currentDraft, poster_url: posterUrl });
                confirmCampaign(campaign.id);
                currentDraft.id = campaign.id;
                campaignCreated = { ...campaign, marketing_message: marketingMessage, poster_url: posterUrl };
            } else {
                // Update existing
                updateCampaign(currentDraft.id, { ...currentDraft, poster_url: posterUrl });
                confirmCampaign(currentDraft.id);
                campaignCreated = { ...currentDraft, status: 'confirmed', poster_url: posterUrl };
            }
        }

        return {
            message: parsed.message,
            draft: currentDraft,
            isComplete: hasRequiredFields,
            confirmed: parsed.farmer_confirmed || (isConfirmation && hasRequiredFields),
            campaignCreated,
            marketingMessage,
            posterUrl
        };

    } catch (error) {
        console.error('Agent error:', error);
        throw error;
    }
}

// Start a new campaign draft
export function startNewCampaign() {
    resetAgent();
    return {
        message: "Hi! I'm here to help you create a new sales campaign. What are you looking to sell today?",
        draft: currentDraft,
        isComplete: false,
        confirmed: false
    };
}
