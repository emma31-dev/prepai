# Mathematical Expression Rendering Feature

## Overview
Added comprehensive support for rendering mathematical expressions, equations, fractions, Greek symbols, and engineering notation in quiz questions, options, and explanations using KaTeX - a fast, self-contained JavaScript library for TeX math rendering.

## Problem Solved
Previously, mathematical expressions like fractions ($\frac{a}{b}$), Greek letters ($\pi$, $\alpha$), equations ($E=mc^2$), and complex formulas were displayed as plain text, making them difficult to read and understand. This feature enables proper mathematical typesetting for STEM subjects.

## Implementation

### 1. Dependencies Added

**Package:** `katex` and `react-katex`
- KaTeX: Fast math typesetting library
- Version: 0.16.28
- Lightweight and self-contained (no external dependencies)
- Faster than MathJax

### 2. MathRenderer Component

**Location:** `frontend/src/components/common/MathRenderer.tsx`

**Features:**
- Automatic detection and rendering of LaTeX expressions
- Supports multiple notation formats:
  - Inline math: `$expression$` or `\(expression\)`
  - Display math: `$$expression$$` or `\[expression\]`
- Error handling with fallback to plain text
- Configurable inline/block display modes
- Auto-scrolling for long expressions

**Usage:**
```tsx
import MathRenderer from '../components/common/MathRenderer';

// Inline math
<MathRenderer content="The area is $\pi r^2$" inline />

// Block/display math
<MathRenderer content="$$\int_{a}^{b} f(x)dx$$" />

// Mixed content
<MathRenderer content="Einstein's equation $E=mc^2$ revolutionized physics." inline />
```

### 3. Quiz Page Integration

**Updated:** `frontend/src/pages/Quiz.tsx`

**Changes:**
- Questions now render with MathRenderer
- Options render with MathRenderer (inline mode)
- Explanations render with MathRenderer
- Detailed explanations render with MathRenderer
- Maintains all styling and interactivity

**Before:**
```tsx
<h2>{question.question}</h2>
<span>{option}</span>
<p>{explanation}</p>
```

**After:**
```tsx
<MathRenderer content={question.question} />
<MathRenderer content={option} inline />
<MathRenderer content={explanation} />
```

### 4. AI Prompt Enhancement

**Updated:** `backend/src/lib/gemini.ts`

**Added LaTeX Requirements:**
- Explicit instructions to use LaTeX notation for all math
- Comprehensive examples of LaTeX syntax
- Subject-specific guidance (Math, Science, Engineering)
- Examples for common expressions:
  - Fractions: `$\frac{a}{b}$`
  - Greek letters: `$\pi$`, `$\alpha$`, `$\theta$`
  - Superscripts: `$x^2$`
  - Subscripts: `$x_1$`
  - Square roots: `$\sqrt{x}$`
  - Integrals: `$\int_{a}^{b}$`
  - Derivatives: `$\frac{d}{dx}$`
  - Vectors: `$\vec{v}$`
  - Matrices: `$\begin{pmatrix} a & b \\ c & d \end{pmatrix}$`

## Supported LaTeX Syntax

### Basic Operations
```latex
$a + b$           → a + b
$a - b$           → a - b
$a \times b$      → a × b
$a \div b$        → a ÷ b
$a \pm b$         → a ± b
$a \neq b$        → a ≠ b
$a \approx b$     → a ≈ b
$a \leq b$        → a ≤ b
$a \geq b$        → a ≥ b
```

### Fractions
```latex
$\frac{a}{b}$                    → a/b (fraction)
$\frac{numerator}{denominator}$  → fraction
$\dfrac{a}{b}$                   → display-style fraction
```

### Greek Letters
```latex
$\alpha$, $\beta$, $\gamma$, $\delta$
$\epsilon$, $\zeta$, $\eta$, $\theta$
$\pi$, $\rho$, $\sigma$, $\tau$
$\phi$, $\chi$, $\psi$, $\omega$
$\Gamma$, $\Delta$, $\Theta$, $\Pi$, $\Sigma$, $\Omega$
```

### Superscripts and Subscripts
```latex
$x^2$             → x²
$x^{10}$          → x¹⁰
$x_1$             → x₁
$x_{i+1}$         → xᵢ₊₁
$x^2_1$           → x²₁
```

### Roots
```latex
$\sqrt{x}$        → √x
$\sqrt[3]{x}$     → ³√x
$\sqrt[n]{x}$     → ⁿ√x
```

### Calculus
```latex
$\int f(x)dx$                    → integral
$\int_{a}^{b} f(x)dx$           → definite integral
$\iint$, $\iiint$               → multiple integrals
$\frac{d}{dx}$                  → derivative
$\frac{\partial f}{\partial x}$ → partial derivative
$\lim_{x \to \infty}$           → limit
```

### Summation and Products
```latex
$\sum_{i=1}^{n} x_i$    → summation
$\prod_{i=1}^{n} x_i$   → product
```

### Vectors and Matrices
```latex
$\vec{v}$                                    → vector
$\overrightarrow{AB}$                       → vector AB
$\begin{pmatrix} a & b \\ c & d \end{pmatrix}$ → 2x2 matrix
$\begin{bmatrix} 1 & 2 \\ 3 & 4 \end{bmatrix}$ → matrix with brackets
```

### Equations
```latex
$E = mc^2$                      → Einstein's equation
$F = ma$                        → Newton's second law
$a^2 + b^2 = c^2$              → Pythagorean theorem
$V = \frac{4}{3}\pi r^3$       → sphere volume
$A = \pi r^2$                  → circle area
```

### Trigonometry
```latex
$\sin(x)$, $\cos(x)$, $\tan(x)$
$\sin^{-1}(x)$, $\arcsin(x)$
$\sin^2(x) + \cos^2(x) = 1$
```

### Logic and Sets
```latex
$\forall$         → for all
$\exists$         → there exists
$\in$             → element of
$\notin$          → not element of
$\subset$         → subset
$\cup$            → union
$\cap$            → intersection
$\emptyset$       → empty set
```

### Chemistry
```latex
$H_2O$            → water
$CO_2$            → carbon dioxide
$C_6H_{12}O_6$    → glucose
$2H_2 + O_2 \rightarrow 2H_2O$ → reaction
```

### Physics
```latex
$\hbar$           → reduced Planck constant
$\lambda$         → wavelength
$\nu$             → frequency
$\Delta E$        → energy change
$\nabla$          → del operator
```

## Examples

### Mathematics Question
```json
{
  "question": "What is the derivative of $f(x) = x^2 + 3x + 2$?",
  "options": [
    "$f'(x) = 2x + 3$",
    "$f'(x) = x^2 + 3$",
    "$f'(x) = 2x + 2$",
    "$f'(x) = x + 3$"
  ],
  "correctAnswer": 0,
  "explanation": "Using the power rule, $\\frac{d}{dx}(x^n) = nx^{n-1}$, we get $f'(x) = 2x + 3$.",
  "detailedExplanation": "To find the derivative, apply the power rule to each term:\n\n$$\\frac{d}{dx}(x^2) = 2x$$\n$$\\frac{d}{dx}(3x) = 3$$\n$$\\frac{d}{dx}(2) = 0$$\n\nTherefore: $$f'(x) = 2x + 3 + 0 = 2x + 3$$"
}
```

### Physics Question
```json
{
  "question": "If an object has mass $m = 5kg$ and acceleration $a = 2m/s^2$, what is the force?",
  "options": [
    "$F = 10N$",
    "$F = 7N$",
    "$F = 3N$",
    "$F = 2.5N$"
  ],
  "correctAnswer": 0,
  "explanation": "Using Newton's second law $F = ma$, we get $F = 5 \\times 2 = 10N$.",
  "detailedExplanation": "Newton's second law states:\n\n$$F = ma$$\n\nSubstituting the given values:\n$$F = (5kg)(2m/s^2) = 10kg \\cdot m/s^2 = 10N$$"
}
```

### Engineering Question
```json
{
  "question": "What is the area of a circle with radius $r = 3cm$? (Use $\\pi \\approx 3.14$)",
  "options": [
    "$A = 28.26cm^2$",
    "$A = 18.84cm^2$",
    "$A = 9.42cm^2$",
    "$A = 6.28cm^2$"
  ],
  "correctAnswer": 0,
  "explanation": "The area formula is $A = \\pi r^2 = 3.14 \\times 3^2 = 28.26cm^2$.",
  "detailedExplanation": "The area of a circle is given by:\n\n$$A = \\pi r^2$$\n\nSubstituting $r = 3cm$ and $\\pi \\approx 3.14$:\n\n$$A = 3.14 \\times (3)^2 = 3.14 \\times 9 = 28.26cm^2$$"
}
```

## Visual Rendering

### Inline Math
Text with inline math like $E=mc^2$ appears seamlessly within sentences.

### Display Math
Centered equations stand out:

$$\int_{a}^{b} f(x)dx = F(b) - F(a)$$

### Complex Expressions
Matrices and multi-line equations:

$$\begin{pmatrix} 
a & b \\ 
c & d 
\end{pmatrix}
\begin{pmatrix} 
x \\ 
y 
\end{pmatrix}
=
\begin{pmatrix} 
ax + by \\ 
cx + dy 
\end{pmatrix}$$

## Performance

- **Fast Rendering**: KaTeX is significantly faster than MathJax
- **No Network Requests**: All rendering happens client-side
- **Small Bundle Size**: ~300KB (minified + gzipped)
- **Caching**: Rendered expressions are cached by the browser

## Browser Support

- Chrome/Edge: Full support
- Firefox: Full support
- Safari: Full support
- Mobile browsers: Full support
- IE11: Not supported (but app doesn't target IE11)

## Accessibility

- **Screen Readers**: KaTeX includes MathML for screen reader support
- **High Contrast**: Math renders properly in high contrast modes
- **Zoom**: Math scales correctly when zooming
- **Copy/Paste**: Users can copy LaTeX source from rendered math

## Error Handling

If LaTeX rendering fails:
1. Component catches the error
2. Falls back to displaying plain text
3. Logs error to console for debugging
4. User sees the raw LaTeX instead of broken rendering

## Testing Checklist

- [ ] Simple inline math renders correctly ($x^2$)
- [ ] Display math renders centered ($$\frac{a}{b}$$)
- [ ] Fractions display properly
- [ ] Greek letters render correctly
- [ ] Superscripts and subscripts work
- [ ] Complex equations render without errors
- [ ] Mixed text and math displays correctly
- [ ] Long expressions scroll horizontally
- [ ] Math in questions displays correctly
- [ ] Math in options displays correctly
- [ ] Math in explanations displays correctly
- [ ] Math in detailed explanations displays correctly
- [ ] Error handling works (invalid LaTeX shows plain text)
- [ ] Mobile rendering is correct
- [ ] Copy/paste preserves LaTeX
- [ ] Screen readers can access math content

## Future Enhancements

1. **Interactive Math**: Allow students to manipulate equations
2. **Step-by-Step Solutions**: Animated equation solving
3. **Graph Rendering**: Add support for plotting functions
4. **Chemistry Diagrams**: Molecular structure rendering
5. **Physics Diagrams**: Vector diagrams, circuit diagrams
6. **Math Input**: Allow students to type LaTeX or use equation editor
7. **Handwriting Recognition**: Convert handwritten math to LaTeX
8. **3D Math**: Render 3D graphs and surfaces
9. **Animation**: Animate mathematical transformations
10. **Export**: Export questions with math to PDF

## Related Files

- `frontend/src/components/common/MathRenderer.tsx` - Math rendering component
- `frontend/src/pages/Quiz.tsx` - Quiz page with math support
- `backend/src/lib/gemini.ts` - AI prompt with LaTeX instructions
- `frontend/package.json` - KaTeX dependencies

## Resources

- [KaTeX Documentation](https://katex.org/)
- [LaTeX Math Symbols](https://www.overleaf.com/learn/latex/List_of_Greek_letters_and_math_symbols)
- [KaTeX Supported Functions](https://katex.org/docs/supported.html)
- [LaTeX Wikibook](https://en.wikibooks.org/wiki/LaTeX/Mathematics)
