
export async function generateImage(prompt) {
    const apiKey = import.meta.env.VITE_OPENAI_API_KEY;

    if (!apiKey) {
        console.warn('Missing OpenAI API Key. Please add VITE_OPENAI_API_KEY to .env');
        // Fallback or throw? 
        // For now, return null to signal failure, or throw error.
        throw new Error('Missing OpenAI API Key');
    }

    try {
        const response = await fetch('https://api.openai.com/v1/images/generations', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: "dall-e-3",
                prompt: prompt,
                n: 1,
                size: "1024x1024",
                quality: "standard",
                style: "natural" // "natural" is better for photos, "vivid" for art
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`OpenAI API Error: ${errorData.error?.message || response.statusText}`);
        }

        const data = await response.json();
        return data.data[0].url;

    } catch (error) {
        console.error('DALL-E Generation Failed:', error);
        throw error;
    }
}
