import { useEffect, useRef } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

interface MathRendererProps {
  content: string;
  className?: string;
  inline?: boolean;
}

/**
 * MathRenderer component that renders mathematical expressions using KaTeX
 * Supports both inline and display math modes
 * 
 * Syntax:
 * - Inline math: $expression$ or \(expression\)
 * - Display math: $$expression$$ or \[expression\]
 * 
 * Examples:
 * - $\pi r^2$ renders as inline math
 * - $$\frac{a}{b}$$ renders as display (block) math
 * - $\sqrt{x^2 + y^2}$ renders square root
 */
const MathRenderer = ({ content, className = '', inline = false }: MathRendererProps) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    try {
      // Parse and render math expressions
      const rendered = renderMathInText(content);
      containerRef.current.innerHTML = rendered;
    } catch (error) {
      console.error('Math rendering error:', error);
      // Fallback to plain text if rendering fails
      containerRef.current.textContent = content;
    }
  }, [content]);

  return (
    <div 
      ref={containerRef} 
      className={`math-content ${inline ? 'inline' : 'block'} ${className}`}
      style={{ 
        lineHeight: inline ? 'inherit' : '1.8',
        overflowX: 'auto',
      }}
    />
  );
};

/**
 * Parse text and render math expressions
 * Supports multiple formats:
 * - $...$ for inline math
 * - $$...$$ for display math
 * - \(...\) for inline math
 * - \[...\] for display math
 */
function renderMathInText(text: string): string {
  let result = text;

  // Replace display math ($$...$$) first
  result = result.replace(/\$\$(.*?)\$\$/gs, (match, math) => {
    try {
      return katex.renderToString(math.trim(), {
        displayMode: true,
        throwOnError: false,
        trust: true,
        strict: false,
      });
    } catch (e) {
      return match;
    }
  });

  // Replace display math (\[...\])
  result = result.replace(/\\\[(.*?)\\\]/gs, (match, math) => {
    try {
      return katex.renderToString(math.trim(), {
        displayMode: true,
        throwOnError: false,
        trust: true,
        strict: false,
      });
    } catch (e) {
      return match;
    }
  });

  // Replace inline math ($...$)
  result = result.replace(/\$([^\$]+?)\$/g, (match, math) => {
    try {
      return katex.renderToString(math.trim(), {
        displayMode: false,
        throwOnError: false,
        trust: true,
        strict: false,
      });
    } catch (e) {
      return match;
    }
  });

  // Replace inline math (\(...\))
  result = result.replace(/\\\((.*?)\\\)/g, (match, math) => {
    try {
      return katex.renderToString(math.trim(), {
        displayMode: false,
        throwOnError: false,
        trust: true,
        strict: false,
      });
    } catch (e) {
      return match;
    }
  });

  return result;
}

export default MathRenderer;

/**
 * Common LaTeX symbols and expressions for reference:
 * 
 * Greek letters:
 * - \alpha, \beta, \gamma, \delta, \epsilon, \pi, \theta, \sigma, \omega
 * 
 * Fractions:
 * - \frac{numerator}{denominator}
 * 
 * Superscripts and subscripts:
 * - x^2 (superscript)
 * - x_1 (subscript)
 * 
 * Square roots:
 * - \sqrt{x}
 * - \sqrt[n]{x} (nth root)
 * 
 * Integrals:
 * - \int, \iint, \iiint
 * - \int_{a}^{b}
 * 
 * Summation:
 * - \sum_{i=1}^{n}
 * 
 * Limits:
 * - \lim_{x \to \infty}
 * 
 * Matrices:
 * - \begin{matrix} a & b \\ c & d \end{matrix}
 * 
 * Equations:
 * - \begin{equation} ... \end{equation}
 * 
 * Common operators:
 * - \times (×), \div (÷), \pm (±), \mp (∓)
 * - \leq (≤), \geq (≥), \neq (≠)
 * - \approx (≈), \equiv (≡)
 * 
 * Calculus:
 * - \frac{d}{dx}, \frac{\partial}{\partial x}
 * 
 * Vectors:
 * - \vec{v}, \overrightarrow{AB}
 * 
 * Sets:
 * - \in, \notin, \subset, \subseteq, \cup, \cap
 * 
 * Logic:
 * - \forall, \exists, \neg, \land, \lor, \implies
 */
