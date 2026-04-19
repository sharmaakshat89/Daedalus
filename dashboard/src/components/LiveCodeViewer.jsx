import { useState, useEffect, useRef } from "react";
import gsap from "gsap";
import useProjectStore from "../store/projectStore";

const syntaxHighlight = (code) => {
  if (!code) return "";
  
  let highlighted = code
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  
  highlighted = highlighted.replace(
    /\b(const|let|var|function|import|export|return|async|await)\b/g,
    '<span class="keyword">$1</span>'
  );
  
  highlighted = highlighted.replace(
    /(['"`])(?:(?!\1)[^\\]|\\.)*\1/g,
    '<span class="string">$&</span>'
  );
  
  highlighted = highlighted.replace(
    /(\/\/.*$)/gm,
    '<span class="comment">$1</span>'
  );
  
  return highlighted;
};

const LiveCodeViewer = () => {
  const [displayedCode, setDisplayedCode] = useState("");
  const [filePath, setFilePath] = useState("");
  const [agentName, setAgentName] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  
  const typingIntervalRef = useRef(null);
  const contentRef = useRef(null);
  const tabRef = useRef(null);
  
  const fileWriting = useProjectStore((state) => state.fileWriting);
  
  useEffect(() => {
    if (fileWriting) {
      if (typingIntervalRef.current) {
        clearInterval(typingIntervalRef.current);
      }
      
      setFilePath(fileWriting.filePath);
      setAgentName(fileWriting.agentName);
      setDisplayedCode("");
      setIsTyping(true);
      
      if (tabRef.current) {
        gsap.fromTo(
          tabRef.current,
          { x: -100, opacity: 0 },
          { x: 0, opacity: 1, duration: 0.3, ease: "power2.out" }
        );
      }
      
      let charIndex = 0;
      const content = fileWriting.content;
      
      typingIntervalRef.current = setInterval(() => {
        if (charIndex < content.length) {
          setDisplayedCode(content.slice(0, charIndex + 1));
          charIndex++;
        } else {
          clearInterval(typingIntervalRef.current);
          typingIntervalRef.current = null;
          setIsTyping(false);
        }
      }, 2);
    }
    
    return () => {
      if (typingIntervalRef.current) {
        clearInterval(typingIntervalRef.current);
      }
    };
  }, [fileWriting]);
  
  return (
    <div style={styles.container}>
      <div ref={tabRef} style={styles.tabBar}>
        <span style={styles.filePath}>{filePath}</span>
        <span style={styles.agentBadge}>{agentName}</span>
      </div>
      <div ref={contentRef} style={styles.codeArea}>
        <pre
          style={styles.code}
          dangerouslySetInnerHTML={{
            __html: syntaxHighlight(displayedCode) + (isTyping ? '<span class="cursor">|</span>' : "")
          }}
        />
      </div>
      <style>{`
        .keyword {
          color: #ff7b72;
        }
        .string {
          color: #a5d6ff;
        }
        .comment {
          color: #8b949e;
          font-style: italic;
        }
        .cursor {
          animation: blink 1s step-end infinite;
        }
        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
      `}</style>
    </div>
  );
};

const styles = {
  container: {
    background: "#0d1117",
    padding: "16px",
    borderRadius: "8px",
    fontFamily: "monospace",
    fontSize: "13px",
    overflow: "hidden"
  },
  tabBar: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: "12px",
    paddingBottom: "12px",
    borderBottom: "1px solid #21262d"
  },
  filePath: {
    color: "#c9d1d9",
    fontSize: "12px"
  },
  agentBadge: {
    background: "#238636",
    color: "#ffffff",
    padding: "2px 8px",
    borderRadius: "12px",
    fontSize: "10px",
    fontWeight: "600"
  },
  codeArea: {
    background: "#0d1117",
    minHeight: "200px",
    maxHeight: "400px",
    overflow: "auto"
  },
  code: {
    margin: 0,
    color: "#c9d1d9",
    lineHeight: "1.5",
    whiteSpace: "pre-wrap",
    wordBreak: "break-all"
  }
};

export default LiveCodeViewer;