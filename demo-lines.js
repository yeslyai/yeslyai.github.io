// Kevin's lines for the website demo call, ANSWERING version: the visitor phones a made-up dental practice
// (Bright Smile Dental) and Kevin answers and books. One source for the captions (call.js) and for the voice
// (engine/render_inbound_demo.py renders audio/<key>.mp3 in the locked Kevin voice and lists the finished set
// in audio/index.json; the demo only plays voice when every line is in that list). DRAFT, not live.
window.YESLY_LINES = {
  "greet": "Thanks for calling Bright Smile Dental, this is Kevin, the practice's AI assistant. Just so you know, this call is recorded. How can I help?",
  "need": "Sure, I can help with that. Uh, have you been to us before, or is this your first visit?",
  "recommend": "Great. Then I'd recommend our check-up and clean. It's six hundred and fifty rand, and it takes about forty-five minutes. I have Tuesday at nine, or Thursday at two. Which suits you better?",
  "price": "A check-up and clean is six hundred and fifty rand, and that includes the full exam. Would you like me to book you in? I have Tuesday at nine, or Thursday at two.",
  "pushPrice": "I understand. Can I ask, is it the price itself, or not knowing what you'd get? The six-fifty covers the exam, the clean and any X-rays you need, so there are no surprises. Shall I book Tuesday at nine?",
  "pushThink": "Of course. Is there, um, anything you're unsure about that I can answer now? If it helps, I can hold Tuesday at nine for you, and you can cancel any time before. Shall I do that?",
  "booked": "Done! You're booked for Tuesday at nine. I'll email your confirmation now, and the practice gets a summary straight away. Thanks for calling, and see you on Tuesday!",
  "transfer": "Of course. Let me put you through to the front desk, and I'll tell them what you need. One moment, please.",
  "byeNo": "No problem at all. If you change your mind, just call back, I'm here any time. Have a great day!",
  "ai": "Yes, I'm the practice's AI assistant, and I'll always say so. I can book you in, or put you through to a person. What would you like?",
  "recorded": "Yes, every call is recorded, and you can ask for a copy any time. How can I help?",
  "stop": "No problem at all. Thanks for calling Bright Smile Dental. Goodbye.",
  "pardon": "Sorry, I didn't catch that. Could you say it again?",
  "sample": "Ah, I should say, this is just a short sample call, so I only follow a few answers here. On a real call, I'd answer that from the practice's own price list. You can also tap an answer on your screen."
};
