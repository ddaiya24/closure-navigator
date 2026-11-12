interface DiagnosisMissingProps {
  /** 개발용: 예시 진단 정보를 불러온다. 없으면 버튼을 숨긴다 */
  onLoadMock?: () => void
}

export function DiagnosisMissing({ onLoadMock }: DiagnosisMissingProps) {
  return (
    <section className="rm-card rm-empty">
      <h2 className="rm-empty__title">먼저 상황 진단을 해 주세요</h2>
      <p className="rm-empty__text">
        업종, 폐업 예정일, 직원과 임대 여부를 알려 주시면 해야 할 일과 마감일을 순서대로 정리해 드려요.
      </p>
      {onLoadMock && (
        <button type="button" className="rm-button" onClick={onLoadMock}>
          mockDiagnosis 불러오기 <span className="rm-tag">개발용</span>
        </button>
      )}
    </section>
  )
}
