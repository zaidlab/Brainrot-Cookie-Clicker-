import {Cookie, FileText, ShieldCheck} from 'lucide-react';
import {useMemo, useState} from 'react';
import type {LegalDocumentId} from '../../data/legalDocuments';
import {
  recordNeutralAgeCheck,
  type AgeBand,
} from '../../services/privacyService';
import {ActionButton} from '../components/ActionButton';
import {LegalDocumentSheet} from './LegalDocumentSheet';

interface AgeGateScreenProps {
  ageBand: AgeBand;
}

const MONTHS: ReadonlyArray<{value: number; label: string}> = [
  {value: 1, label: 'January'},
  {value: 2, label: 'February'},
  {value: 3, label: 'March'},
  {value: 4, label: 'April'},
  {value: 5, label: 'May'},
  {value: 6, label: 'June'},
  {value: 7, label: 'July'},
  {value: 8, label: 'August'},
  {value: 9, label: 'September'},
  {value: 10, label: 'October'},
  {value: 11, label: 'November'},
  {value: 12, label: 'December'},
];

export function AgeGateScreen({ageBand}: AgeGateScreenProps) {
  const [birthMonth, setBirthMonth] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [activeDoc, setActiveDoc] = useState<LegalDocumentId | null>(null);

  const years = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const list: number[] = [];
    for (let y = currentYear; y >= currentYear - 105; y -= 1) {
      list.push(y);
    }
    return list;
  }, []);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const monthNum = Number.parseInt(birthMonth, 10);
    const yearNum = Number.parseInt(birthYear, 10);
    const currentYear = new Date().getFullYear();

    if (
      !Number.isInteger(monthNum) ||
      monthNum < 1 ||
      monthNum > 12 ||
      !Number.isInteger(yearNum) ||
      yearNum < currentYear - 105 ||
      yearNum > currentYear
    ) {
      setValidationError('Please select both your birth month and birth year.');
      return;
    }

    setValidationError(null);
    // Evaluate eligibility and immediately clear inputs from React state.
    recordNeutralAgeCheck(yearNum, monthNum);
    setBirthMonth('');
    setBirthYear('');
  };

  return (
    <main className="relative flex h-full w-full items-center justify-center overflow-y-auto bg-gradient-to-b from-[#5BB9FF] via-[#8ED4FF] to-[#FFE7C7] p-4">
      <section
        aria-label={
          ageBand === 'under_13'
            ? 'Age Eligibility Notice'
            : 'Age Screening Check'
        }
        className="toy-panel w-full max-w-md space-y-5 rounded-3xl p-6 text-[#3B2114]"
      >
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-[3px] border-[#3B2114] bg-[#FFC83D] shadow-[0_4px_0_#3B2114]">
            <Cookie className="h-9 w-9 text-[#3B2114]" aria-hidden="true" />
          </div>
          <h1 className="mt-3 font-display text-2xl font-bold text-[#3B2114]">
            Brainrot Cookie Clicker
          </h1>
          <p className="mt-1 text-xs font-bold text-[#6E4731]">
            {ageBand === 'under_13'
              ? 'Age Eligibility Notice'
              : 'Welcome to the Bakery'}
          </p>
        </div>

        {ageBand === 'under_13' ? (
          <div className="space-y-4">
            <div className="toy-card space-y-2 rounded-2xl bg-[#FFFDF7] p-4">
              <h2 className="font-display text-base font-bold text-[#3B2114]">
                Minimum Age Requirement Not Met
              </h2>
              <p className="text-sm leading-relaxed font-semibold text-[#5C3118]">
                Brainrot Cookie Clicker online accounts, community boards,
                leaderboards, and store access are intended for players aged 13
                and older (or the applicable digital age of consent in your
                region).
              </p>
              <p className="text-xs leading-relaxed font-semibold text-[#6E4731]">
                No personal information, birth date, account profile, analytics,
                or advertising identifiers were collected or sent to any server.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <ActionButton
                variant="secondary"
                onClick={() => setActiveDoc('privacy_policy')}
                className="flex-1"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                Privacy Policy
              </ActionButton>
              <ActionButton
                variant="secondary"
                onClick={() => setActiveDoc('data_disclosure')}
                className="flex-1"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Data Disclosure
              </ActionButton>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5 text-center">
              <h2 className="font-display text-lg font-bold text-[#3B2114]">
                Enter Your Birth Month &amp; Year
              </h2>
              <p className="text-xs leading-relaxed font-semibold text-[#5C3118]">
                Please select your birth month and year before continuing to the
                game.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="age-gate-month"
                  className="block font-display text-xs font-bold text-[#3B2114]"
                >
                  Birth Month
                </label>
                <select
                  id="age-gate-month"
                  value={birthMonth}
                  onChange={(e) => setBirthMonth(e.target.value)}
                  className="min-h-12 w-full rounded-xl border-2 border-[#3B2114] bg-[#FFFDF7] px-3 py-2 text-sm font-bold text-[#3B2114] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2114]"
                >
                  <option value="">Month</option>
                  {MONTHS.map((m) => (
                    <option key={m.value} value={String(m.value)}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="age-gate-year"
                  className="block font-display text-xs font-bold text-[#3B2114]"
                >
                  Birth Year
                </label>
                <select
                  id="age-gate-year"
                  value={birthYear}
                  onChange={(e) => setBirthYear(e.target.value)}
                  className="min-h-12 w-full rounded-xl border-2 border-[#3B2114] bg-[#FFFDF7] px-3 py-2 text-sm font-bold text-[#3B2114] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2114]"
                >
                  <option value="">Year</option>
                  {years.map((y) => (
                    <option key={y} value={String(y)}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {validationError && (
              <p
                role="alert"
                className="rounded-xl border-2 border-[#9E1F38] bg-[#FFE8ED] px-3 py-2 text-xs font-bold text-[#9E1F38]"
              >
                {validationError}
              </p>
            )}

            <ActionButton type="submit" variant="buy" className="w-full text-base">
              Continue
            </ActionButton>

            <div className="rounded-2xl border border-[#DFC7A0] bg-[#F4E4C8]/80 p-3 text-xs leading-relaxed font-semibold text-[#5C3118]">
              <p>
                <strong>Privacy notice:</strong> Your birth month and year are
                used once on this device to check eligibility and are
                immediately discarded. We never store your full birth date.
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs font-bold text-[#3B2114]">
                <button
                  type="button"
                  onClick={() => setActiveDoc('privacy_policy')}
                  className="min-h-10 underline underline-offset-2 hover:text-[#9E1F38]"
                >
                  Privacy Policy
                </button>
                <span aria-hidden="true">&middot;</span>
                <button
                  type="button"
                  onClick={() => setActiveDoc('data_disclosure')}
                  className="min-h-10 underline underline-offset-2 hover:text-[#9E1F38]"
                >
                  What Data Is Collected
                </button>
              </div>
            </div>
          </form>
        )}
      </section>

      <LegalDocumentSheet
        documentId={activeDoc}
        onClose={() => setActiveDoc(null)}
      />
    </main>
  );
}
