# Qwen3-TTS-12Hz-0.6B-Base Prompt Templates

## 1. Voice Clone Prompt
```
Task: Generate speech by cloning a reference voice
Text: [Your text to be spoken]
Reference Audio: [3-second audio sample]
Reference Text: [Transcript of reference audio]
Language: [Chinese/English/Japanese/Korean/German/French/Russian/Portuguese/Spanish/Italian]
```

### Example:
```
Task: Generate speech by cloning a reference voice
Text: "Hello, I am learning to use text-to-speech technology."
Reference Audio: sample_voice.wav
Reference Text: "This is a sample of my voice."
Language: English
```

---

## 2. Voice Design Prompt
```
Task: Design a custom voice based on description
Text: [Your text to be spoken]
Voice Description: [Detailed description of desired voice characteristics]
Language: [Target language]
Emotional Tone: [e.g., happy, sad, angry, neutral, excited]
Speaking Style: [e.g., formal, casual, dramatic, whisper]
```

### Example:
```
Task: Design a custom voice based on description
Text: "The future belongs to those who believe in the beauty of their dreams."
Voice Description: Young female voice, warm and inspirational, with clear pronunciation
Language: English
Emotional Tone: Inspirational and confident
Speaking Style: Formal and engaging
```

---

## 3. Custom Voice (Preset Speaker) Prompt
```
Task: Generate speech with predefined speaker
Text: [Your text to be spoken]
Speaker: [Vivian/Serena/Uncle_Fu/Dylan/Eric/Ryan/Aiden/Ono_Anna/Sohee]
Language: [Preferred language for the speaker]
Instructions: [Optional emotional/stylistic guidance]
```

### Example:
```
Task: Generate speech with predefined speaker
Text: "Welcome to our presentation on artificial intelligence."
Speaker: Ryan
Language: English
Instructions: Speak with enthusiasm and energy
```

---

## 4. Multilingual Voice Clone Prompt
```
Task: Clone voice across multiple languages
Reference Audio: [3-second sample]
Reference Text: [Original language transcript]
Target Languages: [List of languages]
Texts: [Corresponding texts for each language]
```

### Example:
```
Task: Clone voice across multiple languages
Reference Audio: my_voice.wav
Reference Text: "Hello there"
Target Languages: English, Spanish, French
Texts: 
  - English: "Good morning, how are you?"
  - Spanish: "Buenos días, ¿cómo estás?"
  - French: "Bonjour, comment allez-vous?"
```

---

## 5. Streaming Generation Prompt
```
Task: Generate streaming audio in real-time
Text: [Your text - will stream as it's processed]
Speaker/Voice Description: [Reference or description]
Language: [Target language]
Priority: Low-latency streaming
```

### Example:
```
Task: Generate streaming audio in real-time
Text: "This is a real-time demonstration of streaming speech synthesis."
Voice Description: Professional male voice, clear articulation
Language: English
Priority: Low-latency streaming
```

---

## 6. Batch Processing Prompt
```
Task: Generate multiple audio samples in one batch
Batch Items:
  1. Text: [First text], Speaker: [Speaker], Language: [Language]
  2. Text: [Second text], Speaker: [Speaker], Language: [Language]
  3. Text: [Third text], Speaker: [Speaker], Language: [Language]
Output Format: Individual WAV files for each item
```

### Example:
```
Task: Generate multiple audio samples in one batch
Batch Items:
  1. Text: "Welcome!", Speaker: Ryan, Language: English
  2. Text: "Thank you!", Speaker: Vivian, Language: Chinese
  3. Text: "Goodbye!", Speaker: Aiden, Language: English
Output Format: Individual WAV files for each item
```

---

## 7. Advanced Voice Design with Emotions
```
Task: Create expressive speech with detailed emotional control
Text: [Your dialogue or narrative]
Character Profile: [Age, gender, personality traits]
Emotional Arc: [How emotions change through the text]
Prosody Control: 
  - Speaking Rate: [Slow/Normal/Fast]
  - Pitch: [Low/Normal/High]
  - Energy Level: [Low/Normal/High]
Language: [Target language]
```

### Example:
```
Task: Create expressive speech with detailed emotional control
Text: "I can't believe it! This is the best day ever!"
Character Profile: Young female, optimistic, energetic personality
Emotional Arc: Starts surprised, builds to excited and happy
Prosody Control:
  - Speaking Rate: Fast
  - Pitch: High
  - Energy Level: High
Language: English
```

---

## 8. Code-Based Prompt (Python Usage)
```python
# Voice Clone
text = "Your text here"
ref_audio = "reference.wav"
ref_text = "Reference transcript"
language = "English"
output_file = "output.wav"

# Voice Design
instruct = "Detailed voice description and emotional guidance"
language = "English"

# Preset Speaker
speaker = "Ryan"  # or other available speakers
```

---

## Supported Languages
- Chinese
- English
- Japanese
- Korean
- German
- French
- Russian
- Portuguese
- Spanish
- Italian

## Available Preset Speakers
- **Vivian**: Bright, edgy young female (Chinese)
- **Serena**: Warm, gentle young female (Chinese)
- **Uncle_Fu**: Seasoned male, low mellow voice (Chinese)
- **Dylan**: Youthful Beijing male (Chinese - Beijing Dialect)
- **Eric**: Lively Chengdu male (Chinese - Sichuan Dialect)
- **Ryan**: Dynamic male with rhythmic drive (English)
- **Aiden**: Sunny American male (English)
- **Ono_Anna**: Playful Japanese female (Japanese)
- **Sohee**: Warm Korean female (Korean)

---

## Tips for Best Results
1. **For voice cloning**: Use 3 seconds of clear, high-quality audio
2. **For voice design**: Be specific and descriptive about voice characteristics
3. **For emotions**: Describe the emotional state clearly
4. **For languages**: Use native language preference when possible
5. **For streaming**: Short sentences generate faster
6. **For quality**: Use professional-grade reference audio when cloning
