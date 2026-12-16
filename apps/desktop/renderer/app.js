(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const sections = {
    transcribe: '音视频转文字',
    meeting: '会议纪要',
    voice: '语音输入',
    subtitle: '双语字幕',
    translate: '中英互译'
  };
  let selectedFile = null;
  let transcript = '';
  let subtitleSrt = '';
  let mediaRecorder = null;
  let recordChunks = [];
  let recordStarted = 0;
  let recordTimer = null;
  let recognition = null;

  const dictionaryPairs = [
    ['你好','hello'],['谢谢','thanks'],['再见','goodbye'],['是','yes'],['不是','no'],['请','please'],['对不起','sorry'],['欢迎','welcome'],['早上好','good morning'],['晚上好','good evening'],
    ['我','I'],['你','you'],['他','he'],['她','she'],['我们','we'],['他们','they'],['这个','this'],['那个','that'],['什么','what'],['哪里','where'],
    ['谁','who'],['为什么','why'],['如何','how'],['现在','now'],['今天','today'],['明天','tomorrow'],['昨天','yesterday'],['时间','time'],['人','person'],['朋友','friend'],
    ['家','home'],['工作','work'],['学校','school'],['公司','company'],['会议','meeting'],['问题','question'],['答案','answer'],['帮助','help'],['开始','start'],['结束','end'],
    ['继续','continue'],['停止','stop'],['打开','open'],['关闭','close'],['保存','save'],['文件','file'],['音频','audio'],['视频','video'],['文字','text'],['翻译','translation'],
    ['中文','Chinese'],['英文','English'],['语言','language'],['好的','okay'],['需要','need'],['想要','want'],['喜欢','like'],['知道','know'],['看','see'],['听','listen'],
    ['说','speak'],['读','read'],['写','write'],['做','do'],['去','go'],['来','come'],['有','have'],['没有','not have'],['可以','can'],['应该','should'],
    ['重要','important'],['简单','simple'],['快速','fast'],['新','new'],['大','big'],['小','small'],['第一','first'],['最后','last'],['今天怎么样','how are you today'],['很高兴见到你','nice to meet you'],
    ['hello','你好'],['thanks','谢谢'],['goodbye','再见'],['please','请'],['welcome','欢迎'],['meeting','会议'],['question','问题'],['answer','答案'],['help','帮助'],['start','开始']
  ];
  const dict = new Map(dictionaryPairs.map(([a, b]) => [a.toLowerCase(), b]));
  dictionaryPairs.forEach(([a, b]) => dict.set(b.toLowerCase(), a));

  function setStatus(element, text, type) {
    element.textContent = text;
    element.className = `status ${type || ''}`;
  }

  function downloadFile(name, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function formatSize(bytes) {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }

  function selectSection(name) {
    document.querySelectorAll('.nav-item').forEach((button) => button.classList.toggle('active', button.dataset.section === name));
    document.querySelectorAll('.page-section').forEach((section) => section.classList.toggle('active', section.id === `section-${name}`));
    $('pageTitle').textContent = sections[name];
  }

  document.querySelectorAll('.nav-item').forEach((button) => button.addEventListener('click', () => selectSection(button.dataset.section)));

  function showFile(file) {
    if (!file) return;
    selectedFile = file;
    $('fileInfo').textContent = `已选择：${file.name} · ${formatSize(file.size)}`;
    $('fileInfo').classList.remove('hidden');
    $('transcribeButton').disabled = false;
  }

  $('chooseFile').addEventListener('click', async () => {
    if (window.crozzVoice?.openFile) {
      const filePath = await window.crozzVoice.openFile();
      if (filePath) showFile({ name: filePath.split(/[\\/]/).pop(), size: 0, path: filePath });
    } else $('fileInput').click();
  });
  $('fileInput').addEventListener('change', (event) => showFile(event.target.files[0]));
  const drop = $('fileDrop');
  ['dragenter', 'dragover'].forEach((eventName) => drop.addEventListener(eventName, (event) => { event.preventDefault(); drop.classList.add('dragover'); }));
  ['dragleave', 'drop'].forEach((eventName) => drop.addEventListener(eventName, (event) => { event.preventDefault(); drop.classList.remove('dragover'); }));
  drop.addEventListener('drop', (event) => showFile(event.dataTransfer.files[0]));

  $('transcribeButton').addEventListener('click', () => {
    const name = selectedFile?.name || '演示音频';
    transcript = `[演示转写] ${name}\n\n[00:00:00] 这里是示例转写内容。\n[00:00:08] 当前桌面端已完成文件选择和时间轴展示。\n[00:00:16] 请接入本地 Whisper 或兼容 API 进行真实音视频识别。`;
    $('transcriptOutput').value = transcript;
    $('exportSrt').disabled = false;
    $('exportTxt').disabled = false;
  });
  $('transcriptOutput').addEventListener('input', () => { transcript = $('transcriptOutput').value; });
  $('exportTxt').addEventListener('click', () => downloadFile('crozz-transcript.txt', $('transcriptOutput').value, 'text/plain;charset=utf-8'));
  $('exportSrt').addEventListener('click', () => {
    const text = $('transcriptOutput').value || transcript;
    const lines = text.split('\n').filter(Boolean);
    const srt = lines.map((line, index) => `${index + 1}\n00:00:${String(index * 8).padStart(2, '0')},000 --> 00:00:${String(index * 8 + 7).padStart(2, '0')},000\n${line.replace(/^\[[^\]]+\]\s*/, '')}\n`).join('\n');
    downloadFile('crozz-transcript.srt', srt, 'application/x-subrip;charset=utf-8');
  });

  $('startRecord').addEventListener('click', async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordChunks = [];
      mediaRecorder = new MediaRecorder(stream);
      mediaRecorder.ondataavailable = (event) => { if (event.data.size) recordChunks.push(event.data); };
      mediaRecorder.onstop = () => {
        const blob = new Blob(recordChunks, { type: 'audio/webm' });
        $('recordPlayback').src = URL.createObjectURL(blob);
        $('recordPlayback').hidden = false;
        stream.getTracks().forEach((track) => track.stop());
      };
      mediaRecorder.start();
      recordStarted = Date.now();
      recordTimer = setInterval(() => {
        const seconds = Math.floor((Date.now() - recordStarted) / 1000);
        $('recordTimer').textContent = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
      }, 500);
      $('recordStatus').textContent = '正在录音';
      $('recordDot').parentElement.classList.add('recording');
      $('startRecord').disabled = true;
      $('stopRecord').disabled = false;
    } catch (error) {
      $('recordStatus').textContent = `无法录音：${error.message}`;
    }
  });
  $('stopRecord').addEventListener('click', () => {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') mediaRecorder.stop();
    clearInterval(recordTimer);
    $('recordStatus').textContent = '录音完成';
    $('recordDot').parentElement.classList.remove('recording');
    $('startRecord').disabled = false;
    $('stopRecord').disabled = true;
  });
  $('generateMinutes').addEventListener('click', () => {
    $('minutesOutput').value = `# ${$('meetingTopic').value || '会议纪要'}\n日期：${$('meetingDate').value || new Date().toLocaleDateString('zh-CN')}\n\n## 议题\n${$('meetingTopics').value || '待补充'}\n\n## 结论\n${$('meetingConclusions').value || '待补充'}\n\n## 待办事项\n${$('meetingTodos').value || '待补充'}`;
  });
  $('exportMinutes').addEventListener('click', () => downloadFile('会议纪要.txt', $('minutesOutput').value, 'text/plain;charset=utf-8'));

  function toggleRecognition() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      setStatus($('voiceStatus'), '当前环境不支持语音识别，请使用支持 SpeechRecognition 的浏览器。', 'error');
      return;
    }
    if (recognition) { recognition.stop(); return; }
    recognition = new Recognition();
    recognition.lang = 'zh-CN';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let finalText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) finalText += event.results[i][0].transcript;
      $('voiceOutput').value += finalText;
    };
    recognition.onerror = (event) => setStatus($('voiceStatus'), `识别错误：${event.error}`, 'error');
    recognition.onend = () => { recognition = null; $('voiceStart').disabled = false; $('voiceStop').disabled = true; setStatus($('voiceStatus'), '已停止'); };
    recognition.start();
    $('voiceStart').disabled = true;
    $('voiceStop').disabled = false;
    setStatus($('voiceStatus'), '正在聆听…', 'success');
  }
  $('voiceStart').addEventListener('click', toggleRecognition);
  $('voiceStop').addEventListener('click', () => recognition?.stop());
  $('copyVoice').addEventListener('click', async () => { await navigator.clipboard.writeText($('voiceOutput').value); setStatus($('voiceStatus'), '已复制到剪贴板', 'success'); });
  window.crozzVoice?.onToggleVoiceInput(toggleRecognition);

  $('generateSubtitle').addEventListener('click', () => {
    const originals = $('subtitleInput').value.split('\n').map((x) => x.trim()).filter(Boolean);
    const translations = $('subtitleTranslation').value.split('\n').map((x) => x.trim());
    subtitleSrt = originals.map((line, index) => {
      const translation = translations[index] || dict.get(line.toLowerCase()) || '（请补充译文）';
      const start = index * 5;
      const end = start + 4;
      const time = (seconds) => `00:00:${String(seconds).padStart(2, '0')},000`;
      return `${index + 1}\n${time(start)} --> ${time(end)}\n${line}\n${translation}\n`;
    }).join('\n');
    $('subtitleOutput').value = subtitleSrt;
    $('exportSubtitle').disabled = !subtitleSrt;
  });
  $('exportSubtitle').addEventListener('click', () => downloadFile('crozz-bilingual.srt', $('subtitleOutput').value, 'application/x-subrip;charset=utf-8'));

  $('apiKey').value = localStorage.getItem('crozzVoiceApiKey') || '';
  $('apiBase').value = localStorage.getItem('crozzVoiceApiBase') || 'https://api.openai-next.com/v1';
  $('apiModel').value = localStorage.getItem('crozzVoiceApiModel') || 'gpt-4o-mini';
  ['apiKey', 'apiBase', 'apiModel'].forEach((id) => $(id).addEventListener('change', () => {
    localStorage.setItem(id === 'apiKey' ? 'crozzVoiceApiKey' : id === 'apiBase' ? 'crozzVoiceApiBase' : 'crozzVoiceApiModel', $(id).value.trim());
  }));
  $('translateButton').addEventListener('click', async () => {
    const input = $('translateInput').value.trim();
    if (!input) return setStatus($('translateStatus'), '请输入要翻译的内容。', 'error');
    const localResult = dict.get(input.toLowerCase());
    if (localResult) {
      $('translateOutput').value = localResult;
      return setStatus($('translateStatus'), '已使用本地词典翻译。', 'success');
    }
    if (input.length < 24) {
      $('translateOutput').value = input;
      return setStatus($('translateStatus'), '未找到本地词条，请填写 API Key 翻译。', 'error');
    }
    const key = $('apiKey').value.trim();
    if (!key) return setStatus($('translateStatus'), '长句翻译需要 API Key。请前往 crozz.me 每日领码。', 'error');
    const base = $('apiBase').value.trim().replace(/\/$/, '');
    setStatus($('translateStatus'), '正在请求翻译…');
    try {
      const response = await fetch(`${base}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify({ model: $('apiModel').value.trim() || 'gpt-4o-mini', messages: [{ role: 'system', content: '请在中文和英文之间翻译用户内容，只返回译文。' }, { role: 'user', content: input }] })
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      $('translateOutput').value = data.choices?.[0]?.message?.content?.trim() || 'API 未返回译文。';
      setStatus($('translateStatus'), '翻译完成。', 'success');
    } catch (error) {
      setStatus($('translateStatus'), `翻译失败：${error.message}`, 'error');
    }
  });

  $('validateTicket').addEventListener('click', () => {
    const ticket = $('ticketInput').value.trim();
    const valid = ticket.length >= 8 && ticket.length <= 128 && /^[A-Za-z0-9._:-]+$/.test(ticket);
    setStatus($('ticketStatus'), valid ? '票据格式校验通过。' : '票据格式不正确：需为 8–128 位字母、数字或 . _ : -。', valid ? 'success' : 'error');
  });
  $('claimCode').addEventListener('click', (event) => {
    event.preventDefault();
    const url = 'https://crozz.me/voice/';
    if (window.crozzVoice?.openExternal) window.crozzVoice.openExternal(url);
    else window.open(url, '_blank', 'noopener');
  });
})();
