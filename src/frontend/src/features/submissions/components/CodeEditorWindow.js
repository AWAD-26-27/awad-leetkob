import { h, useRef, useState, useEffect } from '../../../lib/react.js';
import { EditorHeader } from './EditorHeader.js';
import { EditorLineGutter } from './EditorLineGutter.js';
import { useCodeDraft } from '../hooks/useCodeDraft.js';

const MIN_LINES = 14;

const DEFAULT_STARTER_CODE = `#include <iostream>

int main() {
    // Viết giải thuật C++ của bạn tại đây
    int a, b;
    if (std::cin >> a >> b) {
        std::cout << (a + b) << "\\n";
    }
    return 0;
}
`;

const countLines = (text) => Math.max((text.match(/\n/g) || []).length + 1, MIN_LINES);

export function CodeEditorWindow({ labId = '1', onSubmit, submitting = false }) {
  const textareaRef = useRef(null);
  const copyTimerRef = useRef(null);
  const { draft, saveCode, lastSaved } = useCodeDraft(labId, DEFAULT_STARTER_CODE);
  const initialDraftRef = useRef(draft);
  const gutterRef = useRef(null);
  const codeRef = useRef(draft);
  const [lineCount, setLineCount] = useState(() => countLines(draft));
  const [copied, setCopied] = useState(false);

  // Load the draft when switching labs and attach native keydown handler
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.value = draft;
    codeRef.current = draft;
    setLineCount(countLines(draft));

    const onNativeKeyDown = (e) => {
      e.stopPropagation();
      if (e.key === 'Tab') {
        e.preventDefault();
        const start = ta.selectionStart;
        const end = ta.selectionEnd;
        const val = ta.value;
        ta.value = val.substring(0, start) + '    ' + val.substring(end);
        ta.selectionStart = ta.selectionEnd = start + 4;
        initialDraftRef.current = ta.value;
        codeRef.current = ta.value;
        saveCode(ta.value);
        setLineCount(countLines(ta.value));
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        if (!submitting && onSubmit) onSubmit(ta.value);
      }
    };
    ta.addEventListener('keydown', onNativeKeyDown);
    return () => ta.removeEventListener('keydown', onNativeKeyDown);
  }, [labId]);

  // Clear the "copied" timer on unmount
  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const getCode = () => (textareaRef.current ? textareaRef.current.value : codeRef.current);

  const handleInput = (e) => {
    const val = e.target.value;
    initialDraftRef.current = val;
    codeRef.current = val;
    saveCode(val);
    setLineCount(countLines(val));
  };

  const handleScroll = (e) => {
    if (gutterRef.current) gutterRef.current.scrollTop = e.target.scrollTop;
  };

  const handleSubmit = (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (submitting) return; // prevent double submit
    if (onSubmit) onSubmit(getCode());
  };

  const handleKeyDown = (e) => {
    e.stopPropagation();
    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = textareaRef.current;
      if (!ta) return;
      // execCommand keeps the undo stack and fires an input event (-> handleInput saves)
      const inserted = globalThis.document?.execCommand?.('insertText', false, '    ');
      if (!inserted) {
        const { selectionStart: start, selectionEnd: end, value: val } = ta;
        ta.value = val.substring(0, start) + '    ' + val.substring(end);
        ta.selectionStart = ta.selectionEnd = start + 4;
        initialDraftRef.current = ta.value;
        codeRef.current = ta.value;
        saveCode(ta.value);
      }
    } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      handleSubmit(e);
    }
  };

  const handleCopy = async () => {
    try {
      await globalThis.navigator.clipboard.writeText(getCode());
      setCopied(true);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false); // clipboard unavailable or permission denied
    }
  };

  const handleReset = () => {
    if (!globalThis.confirm?.('Đặt lại về mã mẫu? Mã hiện tại sẽ bị xóa.')) return;
    if (textareaRef.current) {
      textareaRef.current.value = DEFAULT_STARTER_CODE;
      codeRef.current = DEFAULT_STARTER_CODE;
      saveCode(DEFAULT_STARTER_CODE);
      setLineCount(countLines(DEFAULT_STARTER_CODE));
    }
  };

  const lineNumbers = Array.from({ length: lineCount }, (_, i) => i + 1);

  return h(
    'div',
    {
      className: 'code-editor-container',
      style: {
        backgroundColor: '#0f172a',
        borderRadius: '12px',
        border: '1px solid #334155',
        overflow: 'hidden',
      },
    },
    h(EditorHeader, {
      onCopy: handleCopy,
      copied,
      onReset: handleReset,
      onSubmit: handleSubmit,
      submitting,
    }),
    h(
      'div',
      {
        style: {
          display: 'flex',
          height: '420px',
          resize: 'vertical',
          overflow: 'hidden',
          fontFamily: 'monospace',
          fontSize: '13.5px',
          lineHeight: '1.6',
          position: 'relative',
        },
      },
      h(
        'div',
        { ref: gutterRef, style: { overflow: 'hidden', flexShrink: 0 } },
        h(EditorLineGutter, { lineNumbers }),
        h('div', { style: { height: '24px' } }),
      ),
      h('textarea', {
        id: 'code-editor-textarea',
        ref: textareaRef,
        defaultValue: initialDraftRef.current,
        onInput: handleInput,
        onScroll: handleScroll,
        onKeyDown: handleKeyDown,
        spellCheck: 'false',
        'aria-label': 'Trình soạn thảo mã nguồn C++',
        style: {
          flex: 1,
          padding: '16px 20px',
          backgroundColor: 'transparent',
          color: '#f8fafc',
          border: 'none',
          outline: 'none',
          resize: 'none',
          overflow: 'auto',
          fontFamily: 'monospace',
          fontSize: '13.5px',
          lineHeight: '1.6',
          whiteSpace: 'pre',
          tabSize: 4,
          boxSizing: 'border-box',
        },
      }),
    ),
    h(
      'div',
      {
        style: {
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '8px 16px',
          backgroundColor: '#090d16',
          borderTop: '1px solid #1e293b',
          fontSize: '12px',
          color: '#64748b',
        },
      },
      h('span', null, 'Phím tắt: Ctrl + Enter để nộp bài'),
      h(
        'span',
        { id: 'code-editor-draft-status' },
        lastSaved ? `Đã lưu nháp lúc ${lastSaved}` : 'Tự động lưu nháp',
      ),
    ),
  );
}
