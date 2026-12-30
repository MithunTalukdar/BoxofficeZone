import React from "react";

interface CustomMarkdownProps {
  content: string;
}

export default function CustomMarkdown({ content }: CustomMarkdownProps) {
  if (!content) return null;

  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];

  let currentList: string[] = [];
  let currentTableRows: string[][] = [];
  let elementKey = 0;

  // Inline bold parser (**text** -> <strong>text</strong>)
  const parseInlineStyles = (text: string): React.ReactNode[] => {
    if (!text) return [];
    
    // Split by bold tokens
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={i} className="font-bold text-slate-900 dark:text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return part;
    });
  };

  const flushList = () => {
    if (currentList.length > 0) {
      const listItems = currentList.map((item, idx) => (
        <li key={idx} className="flex gap-2 items-start text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
          <span className="text-red dark:text-blue-400 mt-2 shrink-0 h-1.5 w-1.5 rounded-full bg-current" />
          <span>{parseInlineStyles(item)}</span>
        </li>
      ));
      
      elements.push(
        <ul key={`list-${elementKey++}`} className="space-y-2.5 my-4 pl-1">
          {listItems}
        </ul>
      );
      currentList = [];
    }
  };

  const flushTable = () => {
    if (currentTableRows.length > 0) {
      const headerRow = currentTableRows[0];
      const dataRows = currentTableRows.slice(1);

      elements.push(
        <div 
          key={`table-${elementKey++}`} 
          className="overflow-x-auto my-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm"
        >
          <table className="w-full text-sm border-collapse text-left">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/40 border-b border-slate-200 dark:border-slate-800">
                {headerRow.map((cell, idx) => (
                  <th 
                    key={idx} 
                    className="px-4 py-3.5 font-bold text-slate-800 dark:text-slate-200 border-r last:border-r-0 border-slate-200 dark:border-slate-800"
                  >
                    {parseInlineStyles(cell)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dataRows.map((row, rowIdx) => (
                <tr 
                  key={rowIdx} 
                  className="border-b last:border-b-0 border-slate-150 dark:border-slate-800/80 hover:bg-slate-50/50 dark:hover:bg-slate-900/10 transition-colors"
                >
                  {row.map((cell, colIdx) => (
                    <td 
                      key={colIdx} 
                      className="px-4 py-3 text-slate-600 dark:text-slate-300 border-r last:border-r-0 border-slate-150 dark:border-slate-800 font-medium"
                    >
                      {parseInlineStyles(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      currentTableRows = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Check Table
    if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
      flushList();
      
      // Check if it is a separator line e.g., | --- | --- |
      if (trimmed.includes("---")) {
        continue;
      }
      
      // Parse columns
      const cells = trimmed
        .split("|")
        .slice(1, -1) // remove empty elements at beginning and end
        .map((cell) => cell.trim());
      
      currentTableRows.push(cells);
      continue;
    }

    // Check Bullet List
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      flushTable();
      const contentText = trimmed.slice(2);
      currentList.push(contentText);
      continue;
    }

    // Check Heading Level 3 (standard sub-headers in our docx parser)
    if (trimmed.startsWith("### ")) {
      flushList();
      flushTable();
      
      const headingText = trimmed.slice(4);
      const headingId = headingText
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, ""); // clean leading/trailing dashes
      
      elements.push(
        <h3 
          id={headingId} 
          key={`h3-${elementKey++}`} 
          className="text-lg md:text-xl font-bold text-slate-900 dark:text-white mt-8 mb-4 border-b border-slate-100 dark:border-slate-800 pb-2.5 scroll-mt-24"
        >
          {parseInlineStyles(headingText)}
        </h3>
      );
      continue;
    }

    // Check Empty Line
    if (trimmed === "") {
      flushList();
      flushTable();
      continue;
    }

    // Standard Paragraph Line
    flushList();
    flushTable();
    elements.push(
      <p 
        key={`p-${elementKey++}`} 
        className="text-slate-600 dark:text-slate-300 mb-4 leading-relaxed font-medium text-[15px]"
      >
        {parseInlineStyles(line)}
      </p>
    );
  }

  // Flush remaining elements
  flushList();
  flushTable();

  return <div className="prose dark:prose-invert max-w-none">{elements}</div>;
}
