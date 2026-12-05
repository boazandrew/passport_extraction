import { useState, useRef } from 'react'

const BACKEND_URL = 'http://localhost:8000'

export default function App() {
  const [fileList, setFileList] = useState([])
  const [selectedPreviewIndex, setSelectedPreviewIndex] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [data, setData] = useState(null)
  const [activeTab, setActiveTab] = useState('bio')
  const [copySuccess, setCopySuccess] = useState('')
  const fileInputRef = useRef(null)

  const handleFiles = (incomingFiles) => {
    if (!incomingFiles || incomingFiles.length === 0) return

    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
    const newItems = []

    for (const f of incomingFiles) {
      if (!validTypes.includes(f.type)) {
        setError(`"${f.name}" is not a supported file type. Please upload JPG, PNG, WEBP, or PDF.`)
        continue
      }
      const previewUrl = f.type.startsWith('image/') ? URL.createObjectURL(f) : null
      newItems.push({
        file: f,
        name: f.name,
        size: f.size,
        type: f.type,
        previewUrl,
      })
    }

    if (newItems.length > 0) {
      setError(null)
      setFileList((prev) => {
        const updated = [...prev, ...newItems]
        return updated
      })
      setSelectedPreviewIndex(0)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    if (e.dataTransfer.files) {
      handleFiles(Array.from(e.dataTransfer.files))
    }
  }

  const handleRemoveFile = (indexToRemove, e) => {
    e.stopPropagation()
    setFileList((prev) => {
      const removed = prev[indexToRemove]
      if (removed.previewUrl) {
        URL.revokeObjectURL(removed.previewUrl)
      }
      const updated = prev.filter((_, idx) => idx !== indexToRemove)
      if (selectedPreviewIndex >= updated.length) {
        setSelectedPreviewIndex(Math.max(0, updated.length - 1))
      }
      return updated
    })
  }

  const handleReset = () => {
    fileList.forEach((item) => {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl)
    })
    setFileList([])
    setSelectedPreviewIndex(0)
    setData(null)
    setError(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleExtract = async () => {
    if (fileList.length === 0) return

    setLoading(true)
    setError(null)

    const formData = new FormData()
    fileList.forEach((item) => {
      formData.append('files', item.file)
    })

    try {
      const response = await fetch(`${BACKEND_URL}/api/extract`, {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.detail || `Server error: ${response.status}`)
      }

      const result = await response.json()
      setData(result)
    } catch (err) {
      setError(err.message || 'Failed to extract passport data. Please check your backend connection.')
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = (text, fieldName) => {
    if (!text) return
    navigator.clipboard.writeText(text)
    setCopySuccess(fieldName)
    setTimeout(() => setCopySuccess(''), 2000)
  }

  const downloadJson = () => {
    if (!data) return
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `passport-data-${data.biographical_data?.passport_number || 'export'}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const currentPreview = fileList[selectedPreviewIndex]
  const totalSizeBytes = fileList.reduce((acc, curr) => acc + curr.size, 0)
  const formattedTotalSize = (totalSizeBytes / (1024 * 1024)).toFixed(2)

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 flex flex-col font-sans">
      {/* Top Enterprise Header */}
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-20 px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-200">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div>
            <h1 className="text-base font-semibold text-white tracking-tight">Passport Intelligence Console</h1>
            <p className="text-xs text-slate-400">Multi-Photo & Multi-Page Document Data Extraction</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1 bg-slate-800/80 border border-slate-700 rounded text-xs text-slate-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-pulse"></span>
            <span>Engine Ready</span>
          </div>
          {data && (
            <button
              onClick={downloadJson}
              className="px-3.5 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 border border-slate-700 rounded hover:bg-slate-700 transition"
            >
              Export JSON
            </button>
          )}
          {(fileList.length > 0 || data) && (
            <button
              onClick={handleReset}
              className="px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white transition"
            >
              Reset All
            </button>
          )}
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 flex flex-col gap-6">
        {/* KPI Metric Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
            <div className="text-[11px] font-semibold tracking-wider uppercase text-slate-500 mb-1">Status</div>
            <div className="text-base font-medium text-slate-900">
              {loading ? (
                <span className="text-amber-700 text-sm font-medium">Extracting Multi-Photo Batch...</span>
              ) : data ? (
                <span className="text-emerald-700 text-sm flex items-center gap-1.5 font-semibold">
                  <span className="w-2 h-2 rounded-full bg-emerald-600"></span> Verified & Extracted
                </span>
              ) : (
                <span className="text-slate-500 text-sm">
                  {fileList.length > 0 ? `${fileList.length} file(s) staged` : 'Awaiting Document Photos'}
                </span>
              )}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
            <div className="text-[11px] font-semibold tracking-wider uppercase text-slate-500 mb-1">Passport Number</div>
            <div className="text-base font-mono font-medium text-slate-900">
              {data?.biographical_data?.passport_number || '—'}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
            <div className="text-[11px] font-semibold tracking-wider uppercase text-slate-500 mb-1">Issuing Authority / Country</div>
            <div className="text-base font-medium text-slate-900 truncate">
              {data?.biographical_data?.issuing_country || data?.biographical_data?.country_code || '—'}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
            <div className="text-[11px] font-semibold tracking-wider uppercase text-slate-500 mb-1">Files In Session</div>
            <div className="text-base font-medium text-slate-900">
              {fileList.length > 0 ? (
                <span className="text-slate-800 text-sm font-mono">
                  {fileList.length} image/doc ({formattedTotalSize} MB)
                </span>
              ) : (
                '0 Uploaded'
              )}
            </div>
          </div>
        </section>

        {/* Error Alert */}
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-red-600 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <span>{error}</span>
            </div>
            <button onClick={() => setError(null)} className="text-red-600 hover:text-red-900 text-xs font-semibold">
              Dismiss
            </button>
          </div>
        )}

        {/* 2-Column Split Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start flex-1">
          {/* Left Column: Multi-File Ingestion & Active Preview (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Document Photos ({fileList.length})
                </span>
                {fileList.length > 0 && (
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs text-slate-700 hover:text-slate-950 font-medium flex items-center gap-1"
                  >
                    <span>+ Add More Photos</span>
                  </button>
                )}
              </div>

              <div className="p-4 flex flex-col gap-4">
                {fileList.length === 0 ? (
                  /* Empty State Upload Dropzone */
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center cursor-pointer hover:border-slate-500 hover:bg-slate-50/50 transition flex flex-col items-center justify-center min-h-[340px]"
                  >
                    <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 mb-3">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <p className="text-sm font-medium text-slate-800 mb-1">Click or drag & drop passport photos</p>
                    <p className="text-xs text-slate-500 mb-4 max-w-xs">
                      Upload single or multiple images (Front Bio page, Back Address page, Visas/Stamps) or PDF
                    </p>
                    <span className="px-3.5 py-1.5 bg-slate-900 text-white rounded text-xs font-medium hover:bg-slate-800 transition">
                      Select Photos / Documents
                    </span>
                  </div>
                ) : (
                  /* Multi-file Loaded State */
                  <div className="flex flex-col gap-3">
                    {/* Active Selected Image Viewer */}
                    <div className="relative border border-slate-200 rounded-md bg-slate-900/5 flex items-center justify-center min-h-[300px] max-h-[420px] overflow-hidden p-2">
                      {currentPreview?.previewUrl ? (
                        <img
                          src={currentPreview.previewUrl}
                          alt={currentPreview.name}
                          className="max-h-full max-w-full object-contain rounded"
                        />
                      ) : (
                        <div className="text-center p-6 text-slate-600">
                          <svg className="w-10 h-10 mx-auto text-slate-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          <p className="text-sm font-medium text-slate-800">{currentPreview?.name}</p>
                          <p className="text-xs text-slate-500 mt-1">PDF Document</p>
                        </div>
                      )}
                      <div className="absolute bottom-2 left-2 px-2 py-0.5 bg-slate-900/80 text-white rounded text-[11px] font-mono">
                        Viewing {selectedPreviewIndex + 1} of {fileList.length}
                      </div>
                    </div>

                    {/* Horizontal Photo Thumbnail Carousel */}
                    <div className="flex items-center gap-2 overflow-x-auto py-1 px-0.5">
                      {fileList.map((item, idx) => (
                        <div
                          key={idx}
                          onClick={() => setSelectedPreviewIndex(idx)}
                          className={`relative shrink-0 w-16 h-16 rounded border cursor-pointer overflow-hidden transition ${
                            selectedPreviewIndex === idx
                              ? 'border-slate-900 ring-2 ring-slate-900/20'
                              : 'border-slate-300 opacity-75 hover:opacity-100'
                          }`}
                        >
                          {item.previewUrl ? (
                            <img src={item.previewUrl} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full bg-slate-200 flex items-center justify-center text-[10px] font-semibold text-slate-600">
                              PDF
                            </div>
                          )}
                          <span className="absolute bottom-0 inset-x-0 bg-slate-900/80 text-[9px] text-white text-center py-0.5">
                            #{idx + 1}
                          </span>
                          <button
                            onClick={(e) => handleRemoveFile(idx, e)}
                            className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-slate-900/70 hover:bg-red-600 text-white flex items-center justify-center text-[10px] leading-none transition"
                            title="Remove photo"
                          >
                            ×
                          </button>
                        </div>
                      ))}

                      {/* "+ Add Another" Card */}
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="shrink-0 w-16 h-16 rounded border-2 border-dashed border-slate-300 hover:border-slate-600 text-slate-500 hover:text-slate-800 flex flex-col items-center justify-center transition"
                        title="Add another photo"
                      >
                        <span className="text-base font-semibold">+</span>
                        <span className="text-[9px] uppercase font-medium">Add</span>
                      </button>
                    </div>

                    {/* Action Button */}
                    <button
                      onClick={handleExtract}
                      disabled={loading}
                      className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white font-medium rounded text-sm transition flex items-center justify-center gap-2 shadow-xs cursor-pointer mt-1"
                    >
                      {loading ? (
                        <>
                          <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24" fill="none">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                          </svg>
                          <span>Extracting across {fileList.length} photo(s)...</span>
                        </>
                      ) : (
                        <span>Extract from All {fileList.length} Uploaded File(s)</span>
                      )}
                    </button>
                  </div>
                )}

                {/* Hidden Multi-file input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                  onChange={(e) => handleFiles(Array.from(e.target.files || []))}
                />
              </div>
            </div>
          </div>

          {/* Right Column: Tabbed Structured Extraction (7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden min-h-[520px] flex flex-col">
              {/* Tab Navigation */}
              <div className="border-b border-slate-200 bg-slate-50 px-4 flex items-center gap-1 overflow-x-auto">
                {[
                  { id: 'bio', label: 'Biographical' },
                  { id: 'mrz', label: 'MRZ Lines' },
                  { id: 'supplementary', label: 'Supplementary & Address' },
                  { id: 'travel', label: `Travel & Visas (${(data?.travel_stamps?.length || 0) + (data?.visas?.length || 0)})` },
                  { id: 'json', label: 'Raw JSON' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-3 px-3 text-xs font-medium border-b-2 transition whitespace-nowrap cursor-pointer ${
                      activeTab === tab.id
                        ? 'border-slate-900 text-slate-900 font-semibold bg-white'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Tab Content Panels */}
              <div className="p-6 flex-1 flex flex-col justify-start">
                {copySuccess && (
                  <div className="mb-4 text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1.5 rounded flex items-center justify-between">
                    <span>Copied <strong>{copySuccess}</strong> to clipboard.</span>
                  </div>
                )}

                {!data && !loading && (
                  <div className="h-full flex flex-col items-center justify-center text-center p-12 text-slate-400">
                    <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
                      <svg className="w-6 h-6 stroke-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <p className="text-sm font-medium text-slate-700">No Data Extracted Yet</p>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm">
                      Upload one or more passport photos on the left (Front, Back, Visas) and click "Extract from All Uploaded File(s)".
                    </p>
                  </div>
                )}

                {loading && (
                  <div className="h-full flex flex-col items-center justify-center p-12 text-slate-500">
                    <div className="w-8 h-8 border-2 border-slate-300 border-t-slate-800 rounded-full animate-spin mb-4"></div>
                    <p className="text-sm font-medium text-slate-800">Processing {fileList.length} Uploaded Image(s)...</p>
                    <p className="text-xs text-slate-500 mt-1">Synthesizing Bio data, Machine-Readable Zone, Family relations, and Visas</p>
                  </div>
                )}

                {data && !loading && (
                  <>
                    {/* TAB 1: Biographical Data */}
                    {activeTab === 'bio' && (
                      <div className="flex flex-col gap-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <DataField
                            label="Surname"
                            value={data.biographical_data?.surname}
                            onCopy={() => copyToClipboard(data.biographical_data?.surname, 'Surname')}
                          />
                          <DataField
                            label="Given Names"
                            value={data.biographical_data?.given_names}
                            onCopy={() => copyToClipboard(data.biographical_data?.given_names, 'Given Names')}
                          />
                          <DataField
                            label="Passport Number"
                            value={data.biographical_data?.passport_number}
                            isMono
                            onCopy={() => copyToClipboard(data.biographical_data?.passport_number, 'Passport Number')}
                          />
                          <DataField
                            label="Nationality"
                            value={data.biographical_data?.nationality}
                            onCopy={() => copyToClipboard(data.biographical_data?.nationality, 'Nationality')}
                          />
                          <DataField
                            label="Date of Birth"
                            value={data.biographical_data?.date_of_birth}
                            isMono
                            onCopy={() => copyToClipboard(data.biographical_data?.date_of_birth, 'Date of Birth')}
                          />
                          <DataField
                            label="Sex / Gender"
                            value={data.biographical_data?.sex}
                            onCopy={() => copyToClipboard(data.biographical_data?.sex, 'Sex')}
                          />
                          <DataField
                            label="Place of Birth"
                            value={data.biographical_data?.place_of_birth}
                            onCopy={() => copyToClipboard(data.biographical_data?.place_of_birth, 'Place of Birth')}
                          />
                          <DataField
                            label="Date of Issue"
                            value={data.biographical_data?.date_of_issue}
                            isMono
                            onCopy={() => copyToClipboard(data.biographical_data?.date_of_issue, 'Date of Issue')}
                          />
                          <DataField
                            label="Date of Expiry"
                            value={data.biographical_data?.date_of_expiry}
                            isMono
                            onCopy={() => copyToClipboard(data.biographical_data?.date_of_expiry, 'Date of Expiry')}
                          />
                          <DataField
                            label="Issuing Authority"
                            value={data.biographical_data?.issuing_authority}
                            onCopy={() => copyToClipboard(data.biographical_data?.issuing_authority, 'Issuing Authority')}
                          />
                          <DataField
                            label="National ID / Personal No."
                            value={data.biographical_data?.national_id_number}
                            isMono
                            onCopy={() => copyToClipboard(data.biographical_data?.national_id_number, 'National ID')}
                          />
                          <DataField
                            label="Document Type"
                            value={data.biographical_data?.passport_type}
                            onCopy={() => copyToClipboard(data.biographical_data?.passport_type, 'Document Type')}
                          />
                          <DataField
                            label="Perforated / Punch-Hole No."
                            value={data.biographical_data?.perforated_passport_number}
                            isMono
                            onCopy={() => copyToClipboard(data.biographical_data?.perforated_passport_number, 'Perforated Passport Number')}
                          />
                          <DataField
                            label="DOB in Words Confirmation"
                            value={data.biographical_data?.dob_in_words}
                            onCopy={() => copyToClipboard(data.biographical_data?.dob_in_words, 'DOB in Words')}
                          />
                          <DataField
                            label="Passport Generation / Era"
                            value={data.biographical_data?.passport_era}
                            onCopy={() => copyToClipboard(data.biographical_data?.passport_era, 'Passport Era')}
                          />
                        </div>

                        {data.observations_and_endorsements?.length > 0 && (
                          <div className="mt-2 border-t border-slate-200 pt-4">
                            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-2">
                              Observations / Endorsements
                            </span>
                            <ul className="list-disc pl-5 text-xs text-slate-700 space-y-1">
                              {data.observations_and_endorsements.map((obs, idx) => (
                                <li key={idx}>{obs}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}

                    {/* TAB 2: MRZ Inspection & Parsed Data */}
                    {activeTab === 'mrz' && (
                      <div className="flex flex-col gap-6">
                        {/* Raw MRZ Box */}
                        <div>
                          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-2">
                            Raw Machine-Readable Zone (ICAO Doc 9303)
                          </span>
                          <div className="border border-slate-200 bg-slate-900 text-slate-100 p-4 rounded-md font-mono text-sm leading-relaxed tracking-widest overflow-x-auto">
                            {data.mrz_data?.raw_line_1 && <div>{data.mrz_data.raw_line_1}</div>}
                            {data.mrz_data?.raw_line_2 && <div>{data.mrz_data.raw_line_2}</div>}
                            {data.mrz_data?.raw_line_3 && <div>{data.mrz_data.raw_line_3}</div>}
                            {!data.mrz_data?.raw_line_1 && (
                              <span className="text-slate-500 text-xs font-sans">No MRZ lines detected (e.g. Pre-MRP booklet).</span>
                            )}
                          </div>
                        </div>

                        {/* Parsed MRZ Structured Details */}
                        {data.mrz_data?.parsed && (
                          <div className="flex flex-col gap-4">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                                Parsed MRZ Fields & Check-Digit Verification
                              </span>
                              <span className={`px-2.5 py-0.5 rounded text-xs font-semibold ${
                                data.mrz_data.parsed.overall_valid
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}>
                                {data.mrz_data.parsed.overall_valid ? 'Overall Checksum: Valid ✓' : 'Checksum: Warning'}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <DataField
                                label="MRZ Document Number"
                                value={`${data.mrz_data.parsed.document_number || '—'} (Check: ${data.mrz_data.parsed.document_number_check_digit || '—'})`}
                                isMono
                                onCopy={() => copyToClipboard(data.mrz_data.parsed.document_number, 'MRZ Doc Number')}
                              />
                              <DataField
                                label="MRZ Full Name"
                                value={`${data.mrz_data.parsed.surname || ''} ${data.mrz_data.parsed.given_names || ''}`.trim() || '—'}
                                onCopy={() => copyToClipboard(`${data.mrz_data.parsed.surname} ${data.mrz_data.parsed.given_names}`, 'MRZ Name')}
                              />
                              <DataField
                                label="MRZ Date of Birth"
                                value={`${data.mrz_data.parsed.date_of_birth || '—'} (Check: ${data.mrz_data.parsed.dob_check_digit || '—'})`}
                                isMono
                                onCopy={() => copyToClipboard(data.mrz_data.parsed.date_of_birth, 'MRZ DOB')}
                              />
                              <DataField
                                label="MRZ Expiry Date"
                                value={`${data.mrz_data.parsed.date_of_expiry || '—'} (Check: ${data.mrz_data.parsed.expiry_check_digit || '—'})`}
                                isMono
                                onCopy={() => copyToClipboard(data.mrz_data.parsed.date_of_expiry, 'MRZ Expiry')}
                              />
                              <DataField
                                label="MRZ Nationality / Issuing"
                                value={`${data.mrz_data.parsed.nationality || '—'} / ${data.mrz_data.parsed.issuing_country || '—'}`}
                                onCopy={() => copyToClipboard(data.mrz_data.parsed.nationality, 'MRZ Nationality')}
                              />
                              <DataField
                                label="MRZ Sex / Optional Data"
                                value={`Sex: ${data.mrz_data.parsed.sex || '—'} | Opt: ${data.mrz_data.parsed.optional_data || 'None'}`}
                                onCopy={() => copyToClipboard(data.mrz_data.parsed.optional_data, 'MRZ Optional Data')}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* TAB 3: Supplementary Details */}
                    {activeTab === 'supplementary' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <DataField
                          label="Father's / Guardian's Name"
                          value={data.supplementary_details?.father_name}
                          onCopy={() => copyToClipboard(data.supplementary_details?.father_name, 'Father Name')}
                        />
                        <DataField
                          label="Mother's Name"
                          value={data.supplementary_details?.mother_name}
                          onCopy={() => copyToClipboard(data.supplementary_details?.mother_name, 'Mother Name')}
                        />
                        <DataField
                          label="Spouse's Name"
                          value={data.supplementary_details?.spouse_name}
                          onCopy={() => copyToClipboard(data.supplementary_details?.spouse_name, 'Spouse Name')}
                        />
                        <DataField
                          label="Old Passport Reference"
                          value={data.supplementary_details?.old_passport_number}
                          isMono
                          onCopy={() => copyToClipboard(data.supplementary_details?.old_passport_number, 'Old Passport Number')}
                        />
                        <DataField
                          label="File / Application Number"
                          value={data.supplementary_details?.file_or_application_number}
                          isMono
                          onCopy={() => copyToClipboard(data.supplementary_details?.file_or_application_number, 'File Number')}
                        />
                        <div className="sm:col-span-2">
                          <DataField
                            label="Permanent Address"
                            value={data.supplementary_details?.address}
                            onCopy={() => copyToClipboard(data.supplementary_details?.address, 'Address')}
                          />
                        </div>
                      </div>
                    )}

                    {/* TAB 4: Travel History & Visas */}
                    {activeTab === 'travel' && (
                      <div className="flex flex-col gap-6">
                        {/* Visas */}
                        <div>
                          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-2">
                            Detected Visas ({data.visas?.length || 0})
                          </span>
                          {data.visas?.length > 0 ? (
                            <div className="grid grid-cols-1 gap-3">
                              {data.visas.map((v, i) => (
                                <div key={i} className="border border-slate-200 rounded p-3 bg-slate-50 text-xs">
                                  <div className="flex items-center justify-between font-semibold text-slate-800 mb-1">
                                    <span>{v.issuing_country || 'Visa Foil'} - {v.visa_type || 'General'}</span>
                                    <span className="font-mono">{v.visa_number || ''}</span>
                                  </div>
                                  <div className="grid grid-cols-3 gap-2 text-slate-600 mt-2">
                                    <div>Valid From: <span className="font-mono text-slate-800">{v.valid_from || '—'}</span></div>
                                    <div>Valid Until: <span className="font-mono text-slate-800">{v.valid_until || '—'}</span></div>
                                    <div>Entries: <span className="text-slate-800">{v.number_of_entries || '—'}</span></div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500">No visa foils identified in the uploaded photo(s).</p>
                          )}
                        </div>

                        {/* Border Stamps */}
                        <div>
                          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-2">
                            Immigration & Border Stamps ({data.travel_stamps?.length || 0})
                          </span>
                          {data.travel_stamps?.length > 0 ? (
                            <div className="border border-slate-200 rounded-md overflow-hidden text-xs">
                              <table className="w-full text-left border-collapse">
                                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                                  <tr>
                                    <th className="p-2.5">Type</th>
                                    <th className="p-2.5">Port / Location</th>
                                    <th className="p-2.5">Date</th>
                                    <th className="p-2.5">Remarks</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200">
                                  {data.travel_stamps.map((s, idx) => (
                                    <tr key={idx} className="hover:bg-slate-50/50">
                                      <td className="p-2.5 font-semibold">
                                        <span className={`px-2 py-0.5 rounded text-[11px] ${
                                          s.stamp_type?.toUpperCase() === 'ENTRY'
                                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                            : s.stamp_type?.toUpperCase() === 'EXIT'
                                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                            : 'bg-slate-100 text-slate-700'
                                        }`}>
                                          {s.stamp_type || 'STAMP'}
                                        </span>
                                      </td>
                                      <td className="p-2.5 text-slate-800 font-medium">{s.country_or_port || '—'}</td>
                                      <td className="p-2.5 font-mono text-slate-700">{s.date || '—'}</td>
                                      <td className="p-2.5 text-slate-500">{s.additional_notes || '—'}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500">No border control stamps identified.</p>
                          )}
                        </div>
                      </div>
                    )}

                    {/* TAB 5: Raw JSON */}
                    {activeTab === 'json' && (
                      <div className="relative">
                        <div className="flex justify-end mb-2">
                          <button
                            onClick={() => copyToClipboard(JSON.stringify(data, null, 2), 'Full JSON')}
                            className="text-xs px-2.5 py-1 bg-slate-800 text-slate-200 rounded hover:bg-slate-700 cursor-pointer"
                          >
                            Copy JSON
                          </button>
                        </div>
                        <pre className="bg-slate-900 text-slate-200 p-4 rounded text-xs font-mono overflow-auto max-h-[420px] leading-relaxed">
                          {JSON.stringify(data, null, 2)}
                        </pre>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

function DataField({ label, value, isMono = false, onCopy }) {
  return (
    <div className="border border-slate-200 rounded-md p-3 bg-white hover:border-slate-300 transition group flex flex-col justify-between">
      <div className="flex items-center justify-between mb-1">
        <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{label}</span>
        {value && (
          <button
            onClick={onCopy}
            className="text-[11px] text-slate-400 group-hover:text-slate-700 hover:underline transition cursor-pointer"
            title="Copy value"
          >
            Copy
          </button>
        )}
      </div>
      <div className={`text-sm font-medium ${value ? 'text-slate-900' : 'text-slate-400 italic'} ${isMono ? 'font-mono' : ''}`}>
        {value || 'Not present / Unreadable'}
      </div>
    </div>
  )
}