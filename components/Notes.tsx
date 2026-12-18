type Props = { value: string; saved: string; onChange: (v: string) => void };

export default function Notes({ value, saved, onChange }: Props) {
  return (
    <div>
      <div className="head">
        <div>
          <h2>Trip notes</h2>
          <p>Passport, packing, confirmation numbers, anything else.</p>
        </div>
      </div>
      <textarea
        aria-label="Trip notes"
        placeholder={"- Check passport validity (6 months)\n- Travel insurance\n- Hotel confirmation no.:"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <p className="small">{saved}</p>
    </div>
  );
}
