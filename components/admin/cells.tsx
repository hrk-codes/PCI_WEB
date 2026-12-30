import type { DefaultServerCellComponentProps } from 'payload'
import catalogue from '@/content/catalogue.json'
import { alertStatuses, inquiryStatuses, labelOf } from '@/lib/inquiries'

export const productName = (slug: unknown) => catalogue.find(product => product.slug === slug)?.name ?? String(slug || '')
export const Pill = ({ value, label }: { value: string; label: string }) => <span className="pci-pill" data-value={value}>{label}</span>

export const StatusCell = ({ cellData }: DefaultServerCellComponentProps) => <Pill value={String(cellData || 'new')} label={labelOf(inquiryStatuses, cellData || 'new')}/>
export const AlertCell = ({ cellData }: DefaultServerCellComponentProps) => <Pill value={String(cellData || '')} label={labelOf(alertStatuses, cellData)}/>
export const ProductCell = ({ cellData }: DefaultServerCellComponentProps) => <span>{cellData ? productName(cellData) : '–'}</span>
export const TextCell = ({ cellData }: DefaultServerCellComponentProps) => <span>{String(cellData || '–')}</span>
export const UsedCell = ({ cellData }: DefaultServerCellComponentProps) => <span>{cellData ? 'Yes' : 'No, original text'}</span>
