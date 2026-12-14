import "../__tests__/setupMocks";
// src/tests/setupTests.ts

import '@testing-library/jest-dom'; // Matchers כמו toBeInTheDocument

// בגרסאות Node חדשות (25 ומעלה) יש localStorage מובנה ב-Node, שבלי הגדרה מיוחדת הוא undefined
// ודורס את ה-localStorage של jsdom. כאן מוודאים שתמיד יש localStorage תקין בזיכרון.
if (typeof window !== "undefined" && !window.localStorage) {
  const createStorage = (): Storage => {
    let store: Record<string, string> = {};
    return {
      get length() {
        return Object.keys(store).length;
      },
      key: (index: number) => Object.keys(store)[index] ?? null,
      getItem: (key: string) => (key in store ? store[key] : null),
      setItem: (key: string, value: string) => {
        store[key] = String(value);
      },
      removeItem: (key: string) => {
        delete store[key];
      },
      clear: () => {
        store = {};
      },
    };
  };

  for (const name of ["localStorage", "sessionStorage"] as const) {
    const storage = createStorage();
    Object.defineProperty(window, name, { value: storage, configurable: true });
    Object.defineProperty(globalThis, name, { value: storage, configurable: true });
  }
}
