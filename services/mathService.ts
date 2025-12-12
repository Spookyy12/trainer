import { create, all } from 'https://esm.sh/mathjs@12.4.0';

// Initialize mathjs
const math = create(all);

/**
 * Checks if the user's answer is mathematically equivalent to the derivative of the expression.
 * Since we don't have a CAS running in a heavy backend, we use numerical verification
 * at multiple random points to ensure equivalence.
 */
export const checkDerivative = (expression: string, userAnswer: string): boolean => {
  try {
    if (!userAnswer || userAnswer.trim() === '') return false;

    // 1. Calculate the actual derivative symbolically
    const derivativeNode = math.derivative(expression, 'x');
    
    // 2. Parse the user's answer
    const userNode = math.parse(userAnswer);

    // 3. Compare by evaluating both at random points (x = -5 to 5)
    // This handles simplification differences (e.g., 2x vs x*2 vs x+x)
    for (let i = 0; i < 5; i++) {
      const xVal = (Math.random() * 10) - 5; // Random value between -5 and 5
      // Avoid 0 if division by zero is a risk, though mathjs usually handles Infinity
      const scope = { x: xVal };
      
      const expectedVal = derivativeNode.evaluate(scope);
      const userVal = userNode.evaluate(scope);

      // Check for proximity (floating point tolerance)
      if (Math.abs(expectedVal - userVal) > 0.0001) {
        return false;
      }
    }

    return true;
  } catch (e) {
    console.error("Math parsing error:", e);
    return false;
  }
};

/**
 * Converts a math expression to LaTeX for display using KaTeX.
 */
export const toLatex = (expression: string): string => {
  try {
    if (!expression) return '';
    const node = math.parse(expression);
    return node.toTex({ parenthesis: 'keep' });
  } catch (e) {
    return expression; // Fallback to raw text if parsing fails
  }
};

/**
 * Gets the symbolic derivative string for display
 */
export const getDerivativeString = (expression: string): string => {
    try {
        return math.derivative(expression, 'x').toString();
    } catch (e) {
        return "Error";
    }
}

/**
 * Validates if an input string is a valid math expression
 */
export const isValidExpression = (expr: string): boolean => {
    try {
        math.parse(expr);
        return true;
    } catch {
        return false;
    }
}