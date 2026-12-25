import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import initSqlJs from 'sql.js';
import { Repository, ClientInUseError } from '../core/repository';
import { renderInvoiceHtml } from '../core/invoiceHtml';
import { seedDemo } from '../core/demo';
import type { Business, Client, Invoice, InvoiceStatus } from '../core/types';

// When INVOICE_DESK_SCREENSHOTS is set, the app opens demo data, saves README
// screenshots and a sample PDF into that folder, then quits (used in CI).
const screenshotDir = process.env.INVOICE_DESK_SCREENSHOTS;

let repo: Repository;
let dbPath: string;
let mainWindow: BrowserWindow | null = null;

const today = () => new Date().toISOString().slice(0, 10);

function persist(): void {
  writeFileSync(dbPath, repo.export());
}

async function openDatabase(): Promise<void> {
  const SQL = await initSqlJs({ locateFile: (file) => join(__dirname, file) });
  const dir = screenshotDir ? join(tmpdir(), `invoice-desk-${Date.now()}`) : app.getPath('userData');
  mkdirSync(dir, { recursive: true });
  dbPath = join(dir, 'invoice-desk.sqlite');
  repo = new Repository(SQL, existsSync(dbPath) ? readFileSync(dbPath) : undefined);
  if (screenshotDir) seedDemo(repo, '2026-12-15');
  persist();
}

/** Every handler that changes data saves the database file right after. */
function handle<T>(channel: string, fn: (...args: any[]) => T, writes = false): void {
  ipcMain.handle(channel, (_event, ...args) => {
    const result = fn(...args);
    if (writes) persist();
    return result;
  });
}

async function invoicePdf(id: number): Promise<Buffer> {
  const invoice = repo.getInvoice(id);
  if (!invoice) throw new Error('Invoice not found.');
  const html = renderInvoiceHtml(invoice, repo.getBusiness(), repo.getClient(invoice.clientId)!);
  const win = new BrowserWindow({ show: false, webPreferences: { javascript: false } });
  await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
  const pdf = await win.webContents.printToPDF({ pageSize: 'Letter', printBackground: true });
  win.destroy();
  return pdf;
}

function registerIpc(): void {
  handle('business:get', () => repo.getBusiness());
  handle('business:save', (b: Business) => repo.saveBusiness(b), true);
  handle('clients:list', () => repo.listClients());
  handle('clients:save', (c: Client) => repo.saveClient(c), true);
  handle('clients:delete', (id: number) => {
    try {
      repo.deleteClient(id);
      return { ok: true };
    } catch (e) {
      if (e instanceof ClientInUseError) return { ok: false };
      throw e;
    }
  }, true);
  handle('invoices:list', () => repo.listInvoices());
  handle('invoices:get', (id: number) => repo.getInvoice(id));
  handle('invoices:next', (date: string) => repo.nextNumber(date));
  handle('invoices:save', (i: Invoice) => repo.saveInvoice(i), true);
  handle('invoices:status', (id: number, s: InvoiceStatus) => repo.setStatus(id, s), true);
  handle('invoices:delete', (id: number) => repo.deleteInvoice(id), true);
  handle('summary', () => repo.summary(today()));
  ipcMain.handle('invoices:pdf', async (_e, id: number) => {
    const invoice = repo.getInvoice(id)!;
    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow!, {
      defaultPath: `${invoice.number}.pdf`,
      filters: [{ name: 'PDF', extensions: ['pdf'] }],
    });
    if (canceled || !filePath) return { saved: false };
    writeFileSync(filePath, await invoicePdf(id));
    return { saved: true, filePath };
  });
}

async function takeScreenshots(win: BrowserWindow, dir: string): Promise<void> {
  mkdirSync(dir, { recursive: true });
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const shots: [string, string][] = [
    ['dashboard-en.png', "window.__go('dashboard', 'en')"],
    ['invoices-en.png', "window.__go('invoices', 'en')"],
    ['editor-fr.png', "window.__go('editor', 'fr', 3)"],
  ];
  for (const [file, script] of shots) {
    await win.webContents.executeJavaScript(script);
    await wait(600);
    writeFileSync(join(dir, file), (await win.webContents.capturePage()).toPNG());
  }
  writeFileSync(join(dir, 'sample-invoice-fr.pdf'), await invoicePdf(3));
}

async function createWindow(): Promise<void> {
  mainWindow = new BrowserWindow({
    width: 1200, height: 780, minWidth: 900, minHeight: 600,
    title: 'Invoice Desk', backgroundColor: '#f5f7fa', show: !screenshotDir,
    webPreferences: { preload: join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true },
  });
  mainWindow.removeMenu();
  await mainWindow.loadFile(join(__dirname, 'renderer', 'index.html'));
  if (screenshotDir) {
    await takeScreenshots(mainWindow, screenshotDir);
    app.quit();
  }
}

app.whenReady().then(async () => {
  await openDatabase();
  registerIpc();
  await createWindow();
  app.on('activate', () => BrowserWindow.getAllWindows().length === 0 && createWindow());
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
