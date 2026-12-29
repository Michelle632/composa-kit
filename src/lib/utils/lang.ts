// The current LocaleProvider language, apart from the translation table in i18n.tsx,
// so a component that brings its own text can read the language without bundling that table.
import { createContext, useContext } from "react";

export const LangContext = createContext<string>("en");
export const useLang = () => useContext(LangContext);
