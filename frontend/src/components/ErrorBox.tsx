import { translateMessage } from "../i18n";
export function ErrorBox({ message }: { message: string }) {
  return message ? (
    <p role="alert" className="error">
      {translateMessage(message)}
    </p>
  ) : null;
}
