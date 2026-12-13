import {AlertCircle, FileText, ShieldCheck} from 'lucide-react';
import {
  DATA_DISCLOSURE_AUDIT_ROWS,
  LEGAL_DOCUMENTS,
  type LegalDocumentId,
} from '../../data/legalDocuments';
import {BottomSheet} from '../components/BottomSheet';

interface LegalDocumentSheetProps {
  documentId: LegalDocumentId | null;
  onClose: () => void;
}

export function LegalDocumentSheet({
  documentId,
  onClose,
}: LegalDocumentSheetProps) {
  const doc = documentId ? LEGAL_DOCUMENTS[documentId] : null;

  return (
    <BottomSheet
      open={Boolean(doc)}
      title={doc?.title ?? 'Legal Document'}
      onClose={onClose}
    >
      {doc && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#D4BA92] bg-[#F4E4C8] px-3 py-2 text-xs font-bold text-[#3B2114]">
            <span className="inline-flex items-center gap-1.5">
              <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
              {doc.updatedLabel}
            </span>
            <span className="inline-flex items-center gap-1 text-[#0A6B43]">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              Codebase Audited
            </span>
          </div>

          <div className="flex items-start gap-2 rounded-2xl border-2 border-[#D98200] bg-[#FFF5D6] p-3 text-xs font-semibold text-[#5C3118]">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-[#995A00]"
              aria-hidden="true"
            />
            <p>{doc.reviewNote}</p>
          </div>

          {doc.sections.map((section) => (
            <section
              key={section.heading}
              className="toy-card space-y-2 rounded-2xl p-3.5"
            >
              <h3 className="font-display text-sm font-bold text-[#3B2114]">
                {section.heading}
              </h3>
              {section.paragraphs.map((text) => (
                <p
                  key={text}
                  className="text-xs leading-relaxed font-semibold text-[#5C3118]"
                >
                  {text}
                </p>
              ))}
            </section>
          ))}

          {doc.id === 'data_disclosure' && (
            <div className="space-y-2">
              {DATA_DISCLOSURE_AUDIT_ROWS.map((row) => (
                <div
                  key={row.category}
                  className="toy-card space-y-1 rounded-2xl p-3"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-1">
                    <h4 className="font-display text-sm font-bold text-[#3B2114]">
                      {row.category}
                    </h4>
                    <span className="font-mono text-[11px] font-bold text-[#6E4731]">
                      {row.required}
                    </span>
                  </div>
                  <p className="text-[11px] font-bold text-[#0A6B43]">
                    Storage: {row.whereStored}
                  </p>
                  <p className="text-xs leading-relaxed font-semibold text-[#5C3118]">
                    {row.purpose}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </BottomSheet>
  );
}
