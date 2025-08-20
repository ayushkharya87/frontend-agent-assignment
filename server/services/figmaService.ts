import axios from "axios";

export async function fetchFigmaFile(fileKey: string, token: string): Promise<any> {
  const url = `https://api.figma.com/v1/files/${fileKey}`;
  const resp = await axios.get(url, {
    headers: { "X-Figma-Token": token },
    timeout: 20000,
  });
  return resp.data;
}
