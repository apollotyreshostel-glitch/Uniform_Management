import React from 'react';
import { Printer, Download, Shirt } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Modal, Badge } from '../ui/Primitives';
import { formatDate } from '../../utils/formatters';

export function IssueSlipModal({ issue, onClose }) {
  const { state, categoryMap, commonItemMap, uniformMap, sizeMap } = useApp();
  if (!issue) return null;

  const { appName, appSubtitle, logoUrl } = state.settings;
  const cat = categoryMap[issue.categoryId];
  const isPending = issue.idStatus === 'Pending ID' || !issue.employeeId?.trim();
  const totalQty = issue.items.reduce((s, i) => s + Number(i.quantity || 0), 0);

  const handleDownloadHtml = () => {
    const rowsHtml = issue.items
      .map((item, idx) => {
        const uType = uniformMap[item.uniformTypeId];
        const ciName = commonItemMap[item.commonItemId || uType?.commonItemId]?.name || '—';
        const sLabel = sizeMap[item.sizeId]?.label || '—';
        return `<tr>
          <td style="padding:8px;border:1px solid #e5e7eb;text-align:center">${idx + 1}</td>
          <td style="padding:8px;border:1px solid #e5e7eb">${ciName}</td>
          <td style="padding:8px;border:1px solid #e5e7eb">${uType?.name || 'Item'}${item.isSpecial ? ' (Special)' : ''}</td>
          <td style="padding:8px;border:1px solid #e5e7eb;text-align:center">${sLabel}</td>
          <td style="padding:8px;border:1px solid #e5e7eb;text-align:right;font-weight:bold">${item.quantity}</td>
        </tr>`;
      })
      .join('');
    const html = `<!doctype html><html><head><meta charset="utf-8"/><title>${issue.refNo} Issue Slip</title></head>
      <body style="font-family:Arial,sans-serif;padding:32px;color:#111827">
        <div style="display:flex;justify-content:space-between;border-bottom:2px solid #6d28d9;padding-bottom:14px;margin-bottom:20px">
          <div><h1 style="margin:0;color:#4c1d95">${appName}</h1><p style="margin:2px 0;color:#6b7280;font-size:12px">${appSubtitle}</p></div>
          <div style="text-align:right"><h2 style="margin:0;font-size:18px">UNIFORM ISSUE SLIP</h2><p style="margin:2px 0;font-size:13px;font-weight:bold;color:#6d28d9">${issue.refNo}</p></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:13px;margin-bottom:20px">
          <div><strong>Name:</strong> ${issue.employeeName}</div>
          <div><strong>Issue Date:</strong> ${formatDate(issue.issueDate)}</div>
          <div><strong>ID:</strong> ${issue.employeeId || 'Pending ID'}</div>
          <div><strong>Category:</strong> ${cat?.name || '—'}</div>
          <div><strong>Issued By:</strong> ${issue.issuedBy}</div>
          <div><strong>Remarks:</strong> ${issue.remarks || '—'}</div>
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:13px">
          <thead><tr style="background:#f5f3ff">
            <th style="padding:8px;border:1px solid #e5e7eb">#</th>
            <th style="padding:8px;border:1px solid #e5e7eb;text-align:left">Common Item</th>
            <th style="padding:8px;border:1px solid #e5e7eb;text-align:left">Uniform Type</th>
            <th style="padding:8px;border:1px solid #e5e7eb">Size</th>
            <th style="padding:8px;border:1px solid #e5e7eb;text-align:right">Qty</th>
          </tr></thead>
          <tbody>${rowsHtml}</tbody>
          <tfoot><tr style="background:#ede9fe;font-weight:bold">
            <td colspan="4" style="padding:8px;border:1px solid #e5e7eb">TOTAL UNITS ISSUED</td>
            <td style="padding:8px;border:1px solid #e5e7eb;text-align:right">${totalQty}</td>
          </tr></tfoot>
        </table>
        <div style="display:flex;justify-content:space-between;margin-top:60px;font-size:12px">
          <div style="border-top:1px solid #9ca3af;padding-top:6px;width:190px;text-align:center">Receiver Signature</div>
          <div style="border-top:1px solid #9ca3af;padding-top:6px;width:190px;text-align:center">Authorized Store Officer</div>
        </div>
      </body></html>`;
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${issue.refNo}_Issue_Slip.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <Modal
      open={Boolean(issue)}
      onClose={onClose}
      title="Uniform Issue Slip"
      subtitle={`Reference: ${issue.refNo}`}
      size="lg"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={handleDownloadHtml}>
            <Download className="w-4 h-4" /> Download Slip
          </button>
          <button type="button" className="btn-primary" onClick={() => window.print()}>
            <Printer className="w-4 h-4" /> Print Slip
          </button>
        </>
      }
    >
      <div id="printable-issue-slip" className="bg-white text-slate-900 rounded-xl border border-slate-200 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-brand-700 pb-4 mb-5">
          <div className="flex items-center gap-3">
            {logoUrl ? (
              <img src={logoUrl} alt="logo" className="w-11 h-11 rounded-xl object-contain border border-slate-200" />
            ) : (
              <div className="w-11 h-11 rounded-xl bg-brand-700 text-white flex items-center justify-center">
                <Shirt className="w-5 h-5" />
              </div>
            )}
            <div>
              <h2 className="text-lg font-extrabold text-brand-900">{appName}</h2>
              <p className="text-xs text-slate-500">{appSubtitle}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold tracking-widest uppercase text-slate-500">Uniform Issue Slip</p>
            <p className="text-base font-bold text-brand-700">{issue.refNo}</p>
            <p className="text-xs text-slate-500">{formatDate(issue.issueDate)}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 bg-slate-50 rounded-xl p-4 mb-5 text-xs">
          <div>
            <span className="text-slate-500 block">Full Name</span>
            <span className="font-semibold text-slate-900">{issue.employeeName}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Trainee / Employee ID</span>
            <span className="font-semibold text-slate-900">
              {isPending ? <Badge variant="warning">Pending ID</Badge> : issue.employeeId}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">Category</span>
            <span className="font-semibold text-slate-900">{cat?.name || '—'}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Issued By</span>
            <span className="font-semibold text-slate-900">{issue.issuedBy}</span>
          </div>
          <div className="col-span-2">
            <span className="text-slate-500 block">Remarks</span>
            <span className="font-medium text-slate-800">{issue.remarks || 'Standard uniform issuance'}</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse border border-slate-200">
            <thead>
              <tr className="bg-brand-50 text-brand-900">
                <th className="py-2.5 px-3 border border-slate-200 text-center w-12">S.No</th>
                <th className="py-2.5 px-3 border border-slate-200 text-left">Common Item</th>
                <th className="py-2.5 px-3 border border-slate-200 text-left">Uniform Type</th>
                <th className="py-2.5 px-3 border border-slate-200 text-center">Size</th>
                <th className="py-2.5 px-3 border border-slate-200 text-right">Qty</th>
              </tr>
            </thead>
            <tbody>
              {issue.items.map((item, idx) => {
                const uType = uniformMap[item.uniformTypeId];
                const ciName = commonItemMap[item.commonItemId || uType?.commonItemId]?.name || '—';
                const sLabel = sizeMap[item.sizeId]?.label || '—';
                return (
                  <tr key={idx}>
                    <td className="py-2 px-3 border border-slate-200 text-center">{idx + 1}</td>
                    <td className="py-2 px-3 border border-slate-200 text-slate-600">{ciName}</td>
                    <td className="py-2 px-3 border border-slate-200 font-medium">
                      {uType?.name || 'Item'}
                      {item.isSpecial && (
                        <span className="ml-1.5 text-[10px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded">
                          Special
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-3 border border-slate-200 text-center">{sLabel}</td>
                    <td className="py-2 px-3 border border-slate-200 text-right font-bold">{item.quantity}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 font-bold">
                <td colSpan={4} className="py-2.5 px-3 border border-slate-200">
                  TOTAL UNITS ISSUED
                </td>
                <td className="py-2.5 px-3 border border-slate-200 text-right text-brand-800">{totalQty}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="grid grid-cols-2 gap-8 mt-14 pt-2 text-xs text-slate-600">
          <div className="text-center border-t border-slate-300 pt-2">
            Receiver Signature ({issue.employeeName})
          </div>
          <div className="text-center border-t border-slate-300 pt-2">
            Authorized Store Signatory ({issue.issuedBy})
          </div>
        </div>
      </div>
    </Modal>
  );
}
