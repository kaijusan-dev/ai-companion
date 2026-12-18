import 'dotenv/config';
import { Bot, GrammyError, HttpError } from 'grammy';
import { processMessage } from '../core/brain.js';

const token = process.env.BOT_TOKEN;

if (!token) {
    throw new Error('BOT_TOKEN is missing in .env');
};

const bot = new Bot(token);

bot.on('message:text', async (ctx) => {
    const reply = await processMessage({
        userId: ctx.from.id,
        text: ctx.message.text,
        source: 'telegram'
    });

    await ctx.reply(reply.text);
});
    
bot.catch((err) => {
  const ctx = err.ctx;

  console.error(`Error while handling update ${ctx.update.update_id}:`);

  const e = err.error;

  if (e instanceof GrammyError) {
    console.error("Error in request:", e.description);
  } else if (e instanceof HttpError) {
    console.error("Could not contact Telegram:", e);
  } else {
    console.error("Unknown error:", e);
  }
});

bot.start();

console.log('bot is running')
