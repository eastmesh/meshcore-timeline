"""Disposable end-to-end updater tests; no real systemd service or network."""
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]


class UpdateInstallationTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(prefix="updater-", dir=os.environ.get("TMPDIR"))
        self.addCleanup(self.tmp.cleanup)
        base = Path(self.tmp.name)
        self.home = base / "home"
        self.home.mkdir()
        self.bin = base / "bin"
        self.bin.mkdir()
        self.seed = base / "seed"
        self.seed.mkdir()
        (self.seed / "scripts").mkdir()
        for name in ("update.sh", "service-common.sh", "update-worker.py"):
            shutil.copy2(ROOT / "scripts" / name, self.seed / "scripts" / name)
        (self.seed / ".gitignore").write_text("target/\n")
        (self.seed / "version").write_text("old\n")
        self.env = dict(os.environ, HOME=str(self.home), XDG_CONFIG_HOME=str(self.home / ".config"),
                        PATH=str(self.bin) + ":/usr/bin:/bin", GIT_CONFIG_NOSYSTEM="1",
                        GIT_AUTHOR_NAME="Test", GIT_AUTHOR_EMAIL="test@example.com",
                        GIT_COMMITTER_NAME="Test", GIT_COMMITTER_EMAIL="test@example.com",
                        GIT_CONFIG_COUNT="1", GIT_CONFIG_KEY_0="protocol.https.allow", GIT_CONFIG_VALUE_0="never")
        self.git("init", "-b", "main", cwd=self.seed)
        self.git("add", ".", cwd=self.seed)
        self.git("commit", "-m", "old", cwd=self.seed)
        self.old = self.git("rev-parse", "HEAD", cwd=self.seed).stdout.strip()
        self.remote = base / "remote.git"
        self.git("clone", "--bare", str(self.seed), str(self.remote), cwd=base)
        self.checkout = base / "checkout"
        self.git("clone", str(self.remote), str(self.checkout), cwd=base)
        (self.seed / "version").write_text("new\n")
        self.git("commit", "-am", "new", cwd=self.seed)
        self.new = self.git("rev-parse", "HEAD", cwd=self.seed).stdout.strip()
        self.git("push", str(self.remote), "main", cwd=self.seed)
        self.git("config", "--global", f"url.{self.remote.as_uri()}.insteadOf", "https://github.com/eastmesh/meshcore-timeline.git", cwd=base)
        self.git("config", "--global", "--add", f"url.{self.remote.as_uri()}.insteadOf", "https://github.com/eastmesh/farscape.git", cwd=base)
        self.config = self.home / ".config/meshcore-timeline"
        self.config.mkdir(parents=True)
        (self.config / "bind").write_text("127.0.0.1:8876\n")
        self.unit = self.home / ".config/systemd/user/meshcore-web-preview.service"
        self.unit.parent.mkdir(parents=True)
        self.unit.write_text("fixture\n")
        self.installed = self.home / ".local/libexec/meshcore-web"
        self.installed.parent.mkdir(parents=True)
        self.installed.write_text("old binary\n")
        self.installed.chmod(0o755)
        (self.config / "installed-commit").write_text(self.old + "\n")
        self.log = base / "calls"
        self.env["TEST_LOG"] = str(self.log)
        self.stub("systemctl", 'echo "systemctl $*" >> "$TEST_LOG"\nif [[ "$*" == *MainPID* ]]; then echo $$; fi\n')
        self.stub("curl", 'echo "curl $*" >> "$TEST_LOG"\necho \'{"connection":{}}\'\n')
        self.stub("cmp", 'echo "cmp $*" >> "$TEST_LOG"\nexit 0\n')
        self.stub("cargo", 'echo "cargo $*" >> "$TEST_LOG"\nif [[ ${FAIL_BUILD:-0} == 1 ]]; then exit 42; fi\nmkdir -p target/release\nprintf "new binary\\n" > target/release/meshcore-rust-client\n')

    def stub(self, name, body):
        path = self.bin / name
        path.write_text("#!/bin/bash\nset -e\n" + body)
        path.chmod(0o755)

    def git(self, *args, cwd):
        return subprocess.run(["git", *args], cwd=cwd, env=self.env, text=True, capture_output=True, check=True)

    def run_update(self, *args, **extra):
        return subprocess.run(["bash", "scripts/update.sh", *args], cwd=self.checkout,
                              env={**self.env, **extra}, capture_output=True, text=True)

    def assert_old(self):
        self.assertEqual(self.git("rev-parse", "HEAD", cwd=self.checkout).stdout.strip(), self.old)
        self.assertEqual(self.installed.read_text(), "old binary\n")
        self.assertEqual((self.config / "installed-commit").read_text().strip(), self.old)

    def test_migration_to_fresh_history_preserves_old_checkout(self):
        import json
        newseed = self.checkout.parent / "newseed"
        newseed.mkdir(); (newseed / "scripts").mkdir()
        for name in ("update.sh", "service-common.sh", "update-worker.py"):
            shutil.copy2(ROOT / "tests/fixtures/farscape-updater/scripts" / name, newseed / "scripts" / name)
        (newseed / ".gitignore").write_text("target/\n")
        self.git("init", "-b", "main", cwd=newseed)
        self.git("add", ".", cwd=newseed); self.git("commit", "-m", "fresh", cwd=newseed)
        revision = self.git("rev-parse", "HEAD", cwd=newseed).stdout.strip()
        remote = self.checkout.parent / "farscape.git"
        self.git("clone", "--bare", str(newseed), str(remote), cwd=self.checkout.parent)
        self.git("config", "--global", "--unset-all", f"url.{self.remote.as_uri()}.insteadOf", "https://github.com/eastmesh/farscape.git", cwd=self.checkout.parent)
        self.git("config", "--global", f"url.{remote.as_uri()}.insteadOf", "https://github.com/eastmesh/farscape.git", cwd=self.checkout.parent)
        alias = self.checkout.parent.parent / (self.checkout.parent.name + '-alias')
        alias.symlink_to(self.checkout.parent, target_is_directory=True)
        self.addCleanup(alias.unlink)
        (self.config / "checkout").write_text(str(alias / self.checkout.name))
        command = ['python3', str(ROOT / 'scripts/update-worker.py')]
        check = subprocess.run(command + ['check-update'], env=self.env, text=True, capture_output=True, timeout=20)
        self.assertEqual(check.returncode, 0, check.stderr)
        status = json.loads((self.config / 'update-status.json').read_text())
        self.assertEqual(status['latest'], revision)
        self.assertIn('migration', status['message'].lower())
        self.assertFalse((self.checkout.parent / 'farscape').exists())
        result = subprocess.run(command + ['install-update'], env=self.env, text=True, capture_output=True, timeout=20)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertEqual(self.git('rev-parse', 'HEAD', cwd=self.checkout).stdout.strip(), self.old)
        self.assertEqual((self.config / 'installed-commit').read_text().strip(), revision)
        self.assertEqual((self.config / 'checkout').read_text().strip(), str(self.checkout.parent / 'farscape'))
        self.assertEqual((self.installed.parent / 'meshcore-update-worker.py').read_bytes(),
                         (newseed / 'scripts/update-worker.py').read_bytes())
        (newseed / 'version').write_text('next\n')
        self.git('add', 'version', cwd=newseed)
        self.git('commit', '-m', 'next', cwd=newseed)
        next_revision = self.git('rev-parse', 'HEAD', cwd=newseed).stdout.strip()
        self.git('push', str(remote), 'main', cwd=newseed)
        installed_worker = ['python3', str(self.installed.parent / 'meshcore-update-worker.py')]
        for operation in ('check-update', 'install-update'):
            result = subprocess.run(installed_worker + [operation], env=self.env, text=True, capture_output=True, timeout=20)
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertEqual((self.config / 'installed-commit').read_text().strip(), next_revision)
        self.assertEqual(self.git('rev-parse', 'HEAD', cwd=self.checkout.parent / 'farscape').stdout.strip(), next_revision)
        self.assertEqual(self.git('rev-parse', 'HEAD', cwd=self.checkout).stdout.strip(), self.old)

    def test_migration_requires_check_and_refuses_existing_destination(self):
        (self.config / 'checkout').write_text(str(self.checkout))
        cmd = ['python3', str(ROOT / 'scripts/update-worker.py')]
        def run(op):
            return subprocess.run(cmd + [op], env=self.env, text=True, capture_output=True, timeout=20)
        self.assertNotEqual(run('install-update').returncode, 0)
        self.assertEqual(run('check-update').returncode, 0)
        dest = self.checkout.parent / 'farscape'; dest.mkdir()
        (dest / 'keep').write_text('untouched')
        self.assertNotEqual(run('install-update').returncode, 0)
        self.assertEqual((dest / 'keep').read_text(), 'untouched')
        self.assert_old()

    def test_migration_refuses_changed_upstream_and_dirty_source(self):
        (self.config / 'checkout').write_text(str(self.checkout))
        cmd = ['python3', str(ROOT / 'scripts/update-worker.py')]
        def run(op):
            return subprocess.run(cmd + [op], env=self.env, text=True, capture_output=True, timeout=20)
        self.assertEqual(run('check-update').returncode, 0)
        (self.seed / 'version').write_text('newer')
        self.git('commit', '-am', 'newer', cwd=self.seed)
        self.git('push', str(self.remote), 'main', cwd=self.seed)
        result = run('install-update')
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('check again', result.stderr)
        self.assertFalse((self.checkout.parent / 'farscape').exists())
        (self.checkout / 'version').write_text('local')
        self.assertNotEqual(run('check-update').returncode, 0)
        self.assertEqual((self.checkout / 'version').read_text(), 'local')
        self.assert_old()

    def test_migration_build_failure_preserves_old_install(self):
        (self.config / 'checkout').write_text(str(self.checkout))
        cmd = ['python3', str(ROOT / 'scripts/update-worker.py')]
        check = subprocess.run(cmd + ['check-update'], env=self.env, text=True, capture_output=True, timeout=20)
        self.assertEqual(check.returncode, 0, check.stderr)
        result = subprocess.run(cmd + ['install-update'], env={**self.env, 'FAIL_BUILD':'1'}, text=True, capture_output=True, timeout=20)
        self.assertNotEqual(result.returncode, 0)
        self.assert_old()
        self.assertNotIn('systemctl --user restart', self.log.read_text())
        import json
        self.assertEqual(json.loads((self.config / 'update-status.json').read_text())['state'], 'error')

    def test_migration_metadata_failure_preserves_old_checkout(self):
        import json
        for name in ('update.sh', 'service-common.sh', 'update-worker.py'):
            shutil.copy2(ROOT / 'tests/fixtures/farscape-updater/scripts' / name, self.seed / 'scripts' / name)
        self.git('add', 'scripts', cwd=self.seed)
        self.git('commit', '-m', 'Farscape updater', cwd=self.seed)
        self.git('push', str(self.remote), 'main', cwd=self.seed)
        (self.config / 'checkout').write_text(str(self.checkout))
        cmd = ['python3', str(ROOT / 'scripts/update-worker.py')]
        check = subprocess.run(cmd + ['check-update'], env=self.env, text=True, capture_output=True, timeout=20)
        self.assertEqual(check.returncode, 0, check.stderr)
        self.stub('install', 'if [[ "$*" == *meshcore-update-worker.py* ]]; then exit 42; fi\nexec /usr/bin/install "$@"\n')
        result = subprocess.run(cmd + ['install-update'], env=self.env, text=True, capture_output=True, timeout=20)
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(self.git('rev-parse', 'HEAD', cwd=self.checkout).stdout.strip(), self.old)
        self.assertEqual(self.installed.read_text(), 'new binary\n')
        self.assertFalse((self.config / 'installed-commit').exists())
        self.assertEqual(json.loads((self.config / 'update-status.json').read_text())['state'], 'error')

    def test_bookkeeping_failure_keeps_active_checkout_and_invalidates_metadata(self):
        self.stub("install", 'if [[ "$*" == *meshcore-update-worker.py* ]]; then exit 42; fi\nexec /usr/bin/install "$@"\n')
        result = self.run_update("--expected", self.new)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("metadata", result.stderr.lower())
        self.assertEqual(self.git("rev-parse", "HEAD", cwd=self.checkout).stdout.strip(), self.new)
        self.assertEqual(self.installed.read_text(), "new binary\n")
        self.assertFalse((self.config / "installed-commit").exists())

    def test_worker_respects_shell_update_lock(self):
        import fcntl
        import importlib.util
        spec = importlib.util.spec_from_file_location('worker_lock_test', ROOT / 'scripts/update-worker.py')
        worker = importlib.util.module_from_spec(spec); spec.loader.exec_module(worker)
        (self.config / 'checkout').write_text(str(self.checkout))
        with (self.config / 'update.lock').open('w') as lock:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            with self.assertRaisesRegex((RuntimeError, OSError), 'update|lock'):
                worker.run('check-update', self.config, str(self.remote))
        self.assertFalse((self.checkout / '.git/FETCH_HEAD').exists())

    def test_worker_install_inherits_lock_without_deadlock(self):
        (self.config / 'checkout').write_text(str(self.checkout))
        code = "import importlib.util, pathlib; s=importlib.util.spec_from_file_location('w', %r); w=importlib.util.module_from_spec(s); s.loader.exec_module(w); w.run('install-update', pathlib.Path(%r), %r)" % (str(ROOT / 'scripts/update-worker.py'), str(self.config), str(self.remote))
        result = subprocess.run(['python3', '-c', code], env=self.env, text=True, capture_output=True, timeout=20)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertEqual((self.config / 'installed-commit').read_text().strip(), self.new)

    def test_fast_forward_build_and_activation(self):
        result = self.run_update("--expected", self.new)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertEqual(self.git("rev-parse", "HEAD", cwd=self.checkout).stdout.strip(), self.new)
        self.assertEqual(self.installed.read_text(), "new binary\n")
        self.assertEqual((self.config / "installed-commit").read_text().strip(), self.new)
        self.assertEqual((self.config / "checkout").read_text().strip(), str(self.checkout))
        self.assertEqual((self.installed.parent / "meshcore-web.previous").read_text(), "old binary\n")
        calls = self.log.read_text()
        for command in ("cargo build --release --locked", "cargo test --locked", "systemctl --user restart", "curl "):
            self.assertIn(command, calls)

    def test_build_failure_restores_checkout_and_preserves_install(self):
        result = self.run_update("--expected", self.new, FAIL_BUILD="1")
        self.assertNotEqual(result.returncode, 0)
        self.assert_old()
        self.assertNotIn("systemctl --user restart", self.log.read_text())

    def test_moved_pin_is_rejected_before_build(self):
        result = self.run_update("--expected", self.old)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("Upstream moved", result.stderr)
        self.assert_old()
        self.assertNotIn("cargo ", self.log.read_text())

    def test_dirty_checkout_is_rejected_before_fetch_or_build(self):
        (self.checkout / "version").write_text("local edit\n")
        result = self.run_update("--expected", self.new)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("Checkout is dirty", result.stderr)
        self.assert_old()
        self.assertEqual((self.checkout / "version").read_text(), "local edit\n")
        self.assertNotIn("cargo ", self.log.read_text())
        self.assertFalse((self.checkout / ".git/FETCH_HEAD").exists())


if __name__ == "__main__":
    unittest.main()
