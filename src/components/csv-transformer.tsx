
'use client';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Check, Copy, Download, Trash2, Undo2 } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type CaseConversion = 'none' | 'uppercase' | 'lowercase';
type QuoteType = 'none' | 'double' | 'single';

export function CsvTransformer() {
  const [inputData, setInputData] = useState('');
  const [separator, setSeparator] = useState(',');
  const [customSeparator, setCustomSeparator] = useState('');
  const [prefix, setPrefix] = useState('');
  const [suffix, setSuffix] = useState('');
  const [caseConversion, setCaseConversion] = useState<CaseConversion>('none');
  const [quoteType, setQuoteType] = useState<QuoteType>('double');
  const [removeDuplicates, setRemoveDuplicates] = useState(false);
  const [copyOnPaste, setCopyOnPaste] = useState(false);
  const [clearedInput, setClearedInput] = useState('');
  const [status, setStatus] = useState('');

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const isPasted = useRef(false);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const { outputData, itemCount, duplicateCount } = useMemo(() => {
    let lines = inputData
      .split(/\r?\n/)
      .map(line => {
        const trimmed = line.trim();
        if (caseConversion === 'uppercase') return trimmed.toUpperCase();
        if (caseConversion === 'lowercase') return trimmed.toLowerCase();
        return trimmed;
      })
      .filter(line => line !== '');

    const total = lines.length;
    if (removeDuplicates) {
      lines = [...new Set(lines)];
    }

    const finalLines = lines.map(line => {
      const value = `${prefix}${line}${suffix}`;
      if (quoteType === 'double') return `"${value.replace(/"/g, '""')}"`;
      if (quoteType === 'single') return `'${value.replace(/'/g, "''")}'`;
      return value;
    });

    let joiner = separator === 'other' ? customSeparator : separator;
    if (separator === 'tab') joiner = '\t';

    return {
      outputData: finalLines.join(joiner),
      itemCount: finalLines.length,
      duplicateCount: total - lines.length,
    };
  }, [
    inputData,
    removeDuplicates,
    caseConversion,
    quoteType,
    prefix,
    suffix,
    separator,
    customSeparator,
  ]);

  // A status message describes one specific output, so drop it when that changes.
  useEffect(() => {
    setStatus('');
  }, [outputData]);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(outputData);
      setStatus('Copied to clipboard.');
    } catch {
      setStatus('Copy failed. Select the output and copy it manually.');
    }
  }, [outputData]);

  // Keyed on inputData so a paste that yields identical output still clears the flag.
  useEffect(() => {
    if (!isPasted.current) return;
    isPasted.current = false;
    if (copyOnPaste && outputData) handleCopy();
  }, [inputData]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleDownload = () => {
    // Excel needs a BOM to read non-ASCII text as UTF-8.
    const bom = /[^\x00-\x7F]/.test(outputData) ? '\uFEFF' : '';
    const blob = new Blob([bom + outputData], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'transformed_data.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
    setStatus('Download started: transformed_data.csv');
  };

  const handleClear = () => {
    setClearedInput(inputData);
    setInputData('');
    inputRef.current?.focus();
  };

  const handleUndoClear = () => {
    setInputData(clearedInput);
    setClearedInput('');
    inputRef.current?.focus();
  };

  const canUndoClear = !inputData && clearedInput !== '';
  const missingSeparator = separator === 'other' && customSeparator === '';

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle><h2 id="input-title">Input Data</h2></CardTitle>
            <CardDescription id="input-help">
              Paste your list below, one item per line.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              ref={inputRef}
              value={inputData}
              onChange={e => {
                setInputData(e.target.value);
                setClearedInput('');
              }}
              onPaste={() => {
                isPasted.current = true;
              }}
              aria-labelledby="input-title"
              aria-describedby="input-help"
              placeholder={'Apple\nBanana\nCherry'}
              className="min-h-[140px] font-mono sm:min-h-[200px]"
            />
          </CardContent>
          <CardFooter className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            {canUndoClear ? (
              <Button variant="outline" className="h-11" onClick={handleUndoClear}>
                <Undo2 className="h-4 w-4" />
                Undo clear
              </Button>
            ) : (
              <Button
                variant="outline"
                className="h-11"
                onClick={handleClear}
                disabled={!inputData}
              >
                <Trash2 className="h-4 w-4" />
                Clear
              </Button>
            )}
            <div className="flex items-center gap-2">
              <Switch
                id="copy-on-paste"
                checked={copyOnPaste}
                onCheckedChange={setCopyOnPaste}
              />
              <Label htmlFor="copy-on-paste" className="flex min-h-11 items-center">
                Copy result after paste
              </Label>
            </div>
          </CardFooter>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle><h2 id="output-title">Output CSV</h2></CardTitle>
            <CardDescription>
              {itemCount === 0
                ? 'The result updates as you type.'
                : `${itemCount} ${itemCount === 1 ? 'item' : 'items'}` +
                  (duplicateCount > 0
                    ? `, ${duplicateCount} ${duplicateCount === 1 ? 'duplicate' : 'duplicates'} removed`
                    : '')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              value={outputData}
              readOnly
              aria-labelledby="output-title"
              placeholder="Your CSV output will appear here..."
              className="min-h-[140px] font-mono sm:min-h-[200px]"
            />
          </CardContent>
          <CardFooter className="flex flex-wrap items-center gap-3">
            <Button className="h-11" onClick={handleDownload} disabled={!outputData}>
              <Download className="h-4 w-4" />
              Download .csv
            </Button>
            <Button
              variant="outline"
              className="h-11"
              onClick={handleCopy}
              disabled={!outputData}
            >
              {status === 'Copied to clipboard.' ? (
                <Check className="h-4 w-4" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              Copy
            </Button>
            <p role="status" className="text-sm text-muted-foreground">
              {status}
            </p>
          </CardFooter>
        </Card>
      </div>

      <div className="lg:col-span-1">
        <Card className="lg:sticky lg:top-20">
          <CardHeader>
            <CardTitle><h2>Transformation Options</h2></CardTitle>
            <CardDescription>
              Customize your CSV output.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="separator">Separator</Label>
              <div className="flex gap-2">
                <Select value={separator} onValueChange={setSeparator}>
                  <SelectTrigger id="separator" className="h-11">
                    <SelectValue placeholder="Select separator" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value=",">Comma (,)</SelectItem>
                    <SelectItem value=";">Semicolon (;)</SelectItem>
                    <SelectItem value="tab">Tab</SelectItem>
                    <SelectItem value="|">Pipe (|)</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
                {separator === 'other' && (
                  <Input
                    value={customSeparator}
                    onChange={e => setCustomSeparator(e.target.value)}
                    aria-label="Custom separator character"
                    aria-describedby={missingSeparator ? 'separator-warning' : undefined}
                    placeholder="e.g. #"
                    className="h-11 w-24"
                    maxLength={1}
                  />
                )}
              </div>
              {missingSeparator && (
                <p id="separator-warning" className="text-sm text-muted-foreground">
                  Type a character, or items will be joined with nothing between them.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="prefix">Prefix</Label>
                <Input
                  id="prefix"
                  className="h-11"
                  value={prefix}
                  onChange={e => setPrefix(e.target.value)}
                  placeholder="e.g. ID-"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="suffix">Suffix</Label>
                <Input
                  id="suffix"
                  className="h-11"
                  value={suffix}
                  onChange={e => setSuffix(e.target.value)}
                  placeholder="e.g. -_v1"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="quotes">Enclose in Quotes</Label>
              <Select value={quoteType} onValueChange={v => setQuoteType(v as QuoteType)}>
                <SelectTrigger
                  id="quotes"
                  className="h-11"
                  aria-describedby={quoteType === 'single' ? 'quotes-help' : undefined}
                >
                  <SelectValue placeholder="Select quote style" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  <SelectItem value="double">Double Quotes (")</SelectItem>
                  <SelectItem value="single">Single Quotes (')</SelectItem>
                </SelectContent>
              </Select>
              {quoteType === 'single' && (
                <p id="quotes-help" className="text-sm text-muted-foreground">
                  Good for SQL lists. Spreadsheets expect double quotes.
                </p>
              )}
            </div>

            <div className="space-y-2 rounded-lg border p-4">
              <h3 className="text-sm font-medium">Data Cleaning</h3>
              <div className="flex items-center justify-between gap-4">
                <Label htmlFor="remove-duplicates" className="flex min-h-11 flex-1 items-center">
                  Remove Duplicates
                </Label>
                <Switch
                  id="remove-duplicates"
                  checked={removeDuplicates}
                  onCheckedChange={setRemoveDuplicates}
                />
              </div>
              <div className="flex items-center justify-between gap-4">
                <Label htmlFor="case-conversion">Case Conversion</Label>
                <Select
                  value={caseConversion}
                  onValueChange={v => setCaseConversion(v as CaseConversion)}
                >
                  <SelectTrigger id="case-conversion" className="h-11 w-auto">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem value="uppercase">UPPERCASE</SelectItem>
                    <SelectItem value="lowercase">lowercase</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
