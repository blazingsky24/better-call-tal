import os
import zipfile
from pathlib import Path
from typing import Dict, Tuple, Optional, Any
import numpy as np

try:
    import importlib
    torch = importlib.import_module("torch")
    nn = importlib.import_module("torch.nn")
    F = importlib.import_module("torch.nn.functional")
    TORCH_AVAILABLE = True
except ImportError:
    torch = None
    nn = None
    F = None
    TORCH_AVAILABLE = False


if TORCH_AVAILABLE:
    class FiLMResBlock(nn.Module):
        def __init__(self, channels: int = 128, style_dim: int = 64):
            super().__init__()
            self.conv1 = nn.Conv2d(channels, channels, kernel_size=3, padding=1, bias=False)
            self.bn1 = nn.BatchNorm2d(channels)
            self.conv2 = nn.Conv2d(channels, channels, kernel_size=3, padding=1, bias=False)
            self.bn2 = nn.BatchNorm2d(channels)
            self.film_gen = nn.Linear(style_dim, channels * 2)

        def forward(self, x: "torch.Tensor", style_emb: "torch.Tensor") -> "torch.Tensor":
            residual = x
            out = F.relu(self.bn1(self.conv1(x)))
            out = self.bn2(self.conv2(out))
            gamma_beta = self.film_gen(style_emb)
            gamma, beta = torch.chunk(gamma_beta, 2, dim=1)
            gamma = gamma.unsqueeze(-1).unsqueeze(-1)
            beta = beta.unsqueeze(-1).unsqueeze(-1)
            out = gamma * out + beta
            return F.relu(out + residual)

    class TorchChessFiLMNet(nn.Module):
        def __init__(self, num_players: int = 5, channels: int = 128, num_blocks: int = 4, style_dim: int = 64):
            super().__init__()
            self.player_embedding = nn.Embedding(num_players, style_dim)
            self.input_conv = nn.Sequential(
                nn.Conv2d(18, channels, kernel_size=3, padding=1, bias=False),
                nn.BatchNorm2d(channels),
                nn.ReLU(),
            )
            self.blocks = nn.ModuleList([FiLMResBlock(channels, style_dim) for _ in range(num_blocks)])
            self.policy_head = nn.Sequential(
                nn.Conv2d(channels, 32, kernel_size=1),
                nn.ReLU(),
                nn.Flatten(),
                nn.Linear(32 * 8 * 8, 4096),
            )
            self.value_head = nn.Sequential(
                nn.Conv2d(channels, 4, kernel_size=1),
                nn.ReLU(),
                nn.Flatten(),
                nn.Linear(4 * 8 * 8, 128),
                nn.ReLU(),
                nn.Linear(128, 1),
                nn.Tanh(),
            )

        def forward(self, x: "torch.Tensor", player_id: "torch.Tensor"):
            style_emb = self.player_embedding(player_id)
            out = self.input_conv(x)
            for block in self.blocks:
                out = block(out, style_emb)
            policy_logits = self.policy_head(out)
            value = self.value_head(out)
            return policy_logits, value


STORAGE_SCHEMA = [
    ("player_embedding.weight", (5, 64), "0", np.float32),
    ("input_conv.0.weight", (128, 18, 3, 3), "1", np.float32),
    ("input_conv.1.weight", (128,), "2", np.float32),
    ("input_conv.1.bias", (128,), "3", np.float32),
    ("input_conv.1.running_mean", (128,), "4", np.float32),
    ("input_conv.1.running_var", (128,), "5", np.float32),
    ("blocks.0.conv1.weight", (128, 128, 3, 3), "7", np.float32),
    ("blocks.0.bn1.weight", (128,), "8", np.float32),
    ("blocks.0.bn1.bias", (128,), "9", np.float32),
    ("blocks.0.bn1.running_mean", (128,), "10", np.float32),
    ("blocks.0.bn1.running_var", (128,), "11", np.float32),
    ("blocks.0.conv2.weight", (128, 128, 3, 3), "13", np.float32),
    ("blocks.0.bn2.weight", (128,), "14", np.float32),
    ("blocks.0.bn2.bias", (128,), "15", np.float32),
    ("blocks.0.bn2.running_mean", (128,), "16", np.float32),
    ("blocks.0.bn2.running_var", (128,), "17", np.float32),
    ("blocks.0.film_gen.weight", (256, 64), "19", np.float32),
    ("blocks.0.film_gen.bias", (256,), "20", np.float32),
    ("blocks.1.conv1.weight", (128, 128, 3, 3), "21", np.float32),
    ("blocks.1.bn1.weight", (128,), "22", np.float32),
    ("blocks.1.bn1.bias", (128,), "23", np.float32),
    ("blocks.1.bn1.running_mean", (128,), "24", np.float32),
    ("blocks.1.bn1.running_var", (128,), "25", np.float32),
    ("blocks.1.conv2.weight", (128, 128, 3, 3), "27", np.float32),
    ("blocks.1.bn2.weight", (128,), "28", np.float32),
    ("blocks.1.bn2.bias", (128,), "29", np.float32),
    ("blocks.1.bn2.running_mean", (128,), "30", np.float32),
    ("blocks.1.bn2.running_var", (128,), "31", np.float32),
    ("blocks.1.film_gen.weight", (256, 64), "33", np.float32),
    ("blocks.1.film_gen.bias", (256,), "34", np.float32),
    ("blocks.2.conv1.weight", (128, 128, 3, 3), "35", np.float32),
    ("blocks.2.bn1.weight", (128,), "36", np.float32),
    ("blocks.2.bn1.bias", (128,), "37", np.float32),
    ("blocks.2.bn1.running_mean", (128,), "38", np.float32),
    ("blocks.2.bn1.running_var", (128,), "39", np.float32),
    ("blocks.2.conv2.weight", (128, 128, 3, 3), "41", np.float32),
    ("blocks.2.bn2.weight", (128,), "42", np.float32),
    ("blocks.2.bn2.bias", (128,), "43", np.float32),
    ("blocks.2.bn2.running_mean", (128,), "44", np.float32),
    ("blocks.2.bn2.running_var", (128,), "45", np.float32),
    ("blocks.2.film_gen.weight", (256, 64), "47", np.float32),
    ("blocks.2.film_gen.bias", (256,), "48", np.float32),
    ("blocks.3.conv1.weight", (128, 128, 3, 3), "49", np.float32),
    ("blocks.3.bn1.weight", (128,), "50", np.float32),
    ("blocks.3.bn1.bias", (128,), "51", np.float32),
    ("blocks.3.bn1.running_mean", (128,), "52", np.float32),
    ("blocks.3.bn1.running_var", (128,), "53", np.float32),
    ("blocks.3.conv2.weight", (128, 128, 3, 3), "55", np.float32),
    ("blocks.3.bn2.weight", (128,), "56", np.float32),
    ("blocks.3.bn2.bias", (128,), "57", np.float32),
    ("blocks.3.bn2.running_mean", (128,), "58", np.float32),
    ("blocks.3.bn2.running_var", (128,), "59", np.float32),
    ("blocks.3.film_gen.weight", (256, 64), "61", np.float32),
    ("blocks.3.film_gen.bias", (256,), "62", np.float32),
    ("policy_head.0.weight", (32, 128, 1, 1), "63", np.float32),
    ("policy_head.0.bias", (32,), "64", np.float32),
    ("policy_head.3.weight", (4096, 2048), "65", np.float32),
    ("policy_head.3.bias", (4096,), "66", np.float32),
    ("value_head.0.weight", (4, 128, 1, 1), "67", np.float32),
    ("value_head.0.bias", (4,), "68", np.float32),
    ("value_head.3.weight", (128, 256), "69", np.float32),
    ("value_head.3.bias", (128,), "70", np.float32),
    ("value_head.5.weight", (1, 128), "71", np.float32),
    ("value_head.5.bias", (1,), "72", np.float32),
]


def _im2col_3x3_pad1(x: np.ndarray) -> np.ndarray:
    C = x.shape[0]
    padded = np.pad(x, ((0, 0), (1, 1), (1, 1)), mode="constant")
    cols = np.empty((C, 9, 8, 8), dtype=np.float32)
    idx = 0
    for kh in range(3):
        for kw in range(3):
            cols[:, idx, :, :] = padded[:, kh : kh + 8, kw : kw + 8]
            idx += 1
    return cols.reshape(C * 9, 64)


def _fuse_conv_bn(conv_w: np.ndarray, bn_w: np.ndarray, bn_b: np.ndarray, bn_mean: np.ndarray, bn_var: np.ndarray, eps: float = 1e-5) -> Tuple[np.ndarray, np.ndarray]:
    scale = bn_w / np.sqrt(bn_var + eps)
    w_reshaped = conv_w.reshape(conv_w.shape[0], -1)
    w_fused = w_reshaped * scale[:, None]
    b_fused = (bn_b - bn_mean * scale)[:, None]
    return w_fused.astype(np.float32), b_fused.astype(np.float32)


class ChessFiLMNet:
    def __init__(self, num_players: int = 5):
        self.num_players = num_players
        self.weights: Dict[str, np.ndarray] = {}
        self.fused_input: Optional[Tuple[np.ndarray, np.ndarray]] = None
        self.fused_blocks: list = []
        self._loaded = False

        default_dir = Path(__file__).parent / "chess_film_final"
        default_pth = Path(__file__).parent / "chess_film_final.pth"
        if default_dir.is_dir():
            self.load_from_directory(default_dir)
        elif default_pth.is_file():
            self.load_from_pth(default_pth)

    def to(self, device: Any) -> "ChessFiLMNet":
        return self

    def eval(self) -> "ChessFiLMNet":
        return self

    def load_state_dict(self, state_dict: Any, strict: bool = True):
        if isinstance(state_dict, dict):
            for k, v in state_dict.items():
                if hasattr(v, "detach"):
                    self.weights[k] = v.detach().cpu().numpy().astype(np.float32)
                elif isinstance(v, np.ndarray):
                    self.weights[k] = v.astype(np.float32)
            self._prepare_fused_layers()
            self._loaded = True
        return self

    def load_from_directory(self, folder_path: str | Path):
        folder = Path(folder_path)
        data_dir = folder / "data"
        if not data_dir.is_dir():
            raise FileNotFoundError(f"Could not find data directory inside {folder}")

        for name, shape, storage_idx, dtype in STORAGE_SCHEMA:
            fpath = data_dir / storage_idx
            raw = np.fromfile(str(fpath), dtype=dtype)
            self.weights[name] = raw.reshape(shape)

        self._prepare_fused_layers()
        self._loaded = True

    def load_from_pth(self, pth_path: str | Path):
        pth = Path(pth_path)
        if pth.is_dir():
            return self.load_from_directory(pth)
        with zipfile.ZipFile(str(pth), "r") as zf:
            names = zf.namelist()
            for name, shape, storage_idx, dtype in STORAGE_SCHEMA:
                target = next((n for n in names if n.endswith(f"/data/{storage_idx}") or n == f"data/{storage_idx}"), None)
                if target is None:
                    raise KeyError(f"Storage {storage_idx} for {name} not found in {pth}")
                raw = np.frombuffer(zf.read(target), dtype=dtype).copy()
                self.weights[name] = raw.reshape(shape)

        self._prepare_fused_layers()
        self._loaded = True

    def _prepare_fused_layers(self):
        w = self.weights
        self.fused_input = _fuse_conv_bn(
            w["input_conv.0.weight"],
            w["input_conv.1.weight"],
            w["input_conv.1.bias"],
            w["input_conv.1.running_mean"],
            w["input_conv.1.running_var"],
        )
        self.fused_blocks = []
        for i in range(4):
            c1_w, c1_b = _fuse_conv_bn(
                w[f"blocks.{i}.conv1.weight"],
                w[f"blocks.{i}.bn1.weight"],
                w[f"blocks.{i}.bn1.bias"],
                w[f"blocks.{i}.bn1.running_mean"],
                w[f"blocks.{i}.bn1.running_var"],
            )
            c2_w, c2_b = _fuse_conv_bn(
                w[f"blocks.{i}.conv2.weight"],
                w[f"blocks.{i}.bn2.weight"],
                w[f"blocks.{i}.bn2.bias"],
                w[f"blocks.{i}.bn2.running_mean"],
                w[f"blocks.{i}.bn2.running_var"],
            )
            film_w = w[f"blocks.{i}.film_gen.weight"]
            film_b = w[f"blocks.{i}.film_gen.bias"]
            self.fused_blocks.append((c1_w, c1_b, c2_w, c2_b, film_w, film_b))

    def forward_numpy(self, x_tensor: np.ndarray, persona_id: int, return_telemetry: bool = False):
        if not self._loaded:
            raise RuntimeError("ChessFiLMNet weights have not been loaded.")

        if x_tensor.ndim == 4:
            x = x_tensor[0]
        else:
            x = x_tensor

        w = self.weights
        pid = int(persona_id) % self.num_players
        style_emb = w["player_embedding.weight"][pid]

        in_w, in_b = self.fused_input
        cols = _im2col_3x3_pad1(x)
        out = np.maximum(0.0, in_w @ cols + in_b).reshape(128, 8, 8)

        film_telemetry = []

        for block_idx, (c1_w, c1_b, c2_w, c2_b, film_w, film_b) in enumerate(self.fused_blocks):
            residual = out
            h = np.maximum(0.0, c1_w @ _im2col_3x3_pad1(out) + c1_b).reshape(128, 8, 8)
            h = (c2_w @ _im2col_3x3_pad1(h) + c2_b).reshape(128, 8, 8)
            gamma_beta = film_w @ style_emb + film_b
            gamma = gamma_beta[:128]
            beta = gamma_beta[128:]
            h = gamma[:, None, None] * h + beta[:, None, None]
            out = np.maximum(0.0, h + residual)

            if return_telemetry:
                film_telemetry.append({
                    "block": block_idx + 1,
                    "gamma_mean": round(float(np.mean(gamma)), 4),
                    "gamma_std": round(float(np.std(gamma)), 4),
                    "gamma_max": round(float(np.max(gamma)), 4),
                    "beta_mean": round(float(np.mean(beta)), 4),
                    "beta_std": round(float(np.std(beta)), 4),
                    "activation_energy": round(float(np.mean(out)), 4),
                })

        out_flat = out.reshape(128, 64)
        p_conv_w = w["policy_head.0.weight"].reshape(32, 128)
        p_conv_b = w["policy_head.0.bias"][:, None]
        p_hidden = np.maximum(0.0, p_conv_w @ out_flat + p_conv_b).reshape(2048)
        policy_logits = w["policy_head.3.weight"] @ p_hidden + w["policy_head.3.bias"]

        v_conv_w = w["value_head.0.weight"].reshape(4, 128)
        v_conv_b = w["value_head.0.bias"][:, None]
        v_hidden1 = np.maximum(0.0, v_conv_w @ out_flat + v_conv_b).reshape(256)
        v_hidden2 = np.maximum(0.0, w["value_head.3.weight"] @ v_hidden1 + w["value_head.3.bias"])
        v_raw = w["value_head.5.weight"] @ v_hidden2 + w["value_head.5.bias"]
        value = np.tanh(v_raw)

        if return_telemetry:
            return policy_logits[None, :], value[None, :], {
                "style_vector_norm": round(float(np.linalg.norm(style_emb)), 4),
                "style_preview": [round(float(v), 3) for v in style_emb[:8]],
                "blocks": film_telemetry,
            }

        return policy_logits[None, :], value[None, :]

    def __call__(self, x: Any, persona_id: Any, return_telemetry: bool = False):
        if hasattr(x, "detach"):
            x_np = x.detach().cpu().numpy()
        else:
            x_np = np.asarray(x, dtype=np.float32)

        if hasattr(persona_id, "item"):
            pid = int(persona_id.item())
        elif isinstance(persona_id, (list, tuple, np.ndarray)):
            pid = int(persona_id[0])
        else:
            pid = int(persona_id)

        res = self.forward_numpy(x_np, pid, return_telemetry=return_telemetry)
        if TORCH_AVAILABLE and hasattr(x, "detach") and not return_telemetry:
            logits, val = res
            return torch.from_numpy(logits), torch.from_numpy(val)
        return res


def ensure_pth_archive(base_dir: str | Path = ".") -> Path:
    base = Path(base_dir)
    pth_path = base / "chess_film_final.pth"
    folder_path = base / "chess_film_final"
    if not pth_path.exists() and folder_path.is_dir():
        with zipfile.ZipFile(str(pth_path), "w", compression=zipfile.ZIP_STORED) as zf:
            for root, _, files in os.walk(str(folder_path)):
                for file in files:
                    full_p = os.path.join(root, file)
                    rel_p = os.path.relpath(full_p, str(base)).replace(os.sep, "/")
                    zf.write(full_p, rel_p)
    return pth_path
