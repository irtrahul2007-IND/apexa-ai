export function isSpeechRecognitionSupported(): boolean {
  return typeof window !== 'undefined' && Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
}

export function startVoiceInput(
  onResult: (transcript: string) => void,
  onError: (msg: string) => void
): () => void {
  const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!SR) {
    onError('Voice input not supported on this browser.');
    return () => {};
  }
  const recognition = new SR();
  recognition.lang = 'en-IN';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.onresult = (event: any) => {
    const transcript = event.results?.[0]?.[0]?.transcript;
    if (transcript) onResult(transcript);
  };
  recognition.onerror = (event: any) => {
    onError(`Voice error: ${event.error || 'unknown'}`);
  };
  recognition.start();
  return () => recognition.stop();
}

export function chunkTextForTTS(text: string, maxLen = 200): string[] {
  const sentences = text.replace(/\s+/g, ' ').match(/[^.!?]+[.!?]*/g) || [text];
  const chunks: string[] = [];
  let current = '';
  for (const s of sentences) {
    if ((current + s).length <= maxLen) {
      current += s;
    } else {
      if (current.trim()) chunks.push(current.trim());
      current = s.slice(0, maxLen);
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

export function stopTTS() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
