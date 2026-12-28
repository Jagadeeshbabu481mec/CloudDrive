import { fetchAuthSession } from "aws-amplify/auth";
import { useState, useEffect, useRef } from "react";

import {
  LayoutDashboard,
  FolderOpen,
  Clock,
  Star,
  Share2,
  Trash2,
  Settings,
  Search,
  Bell,
  Plus,
  Upload,
  FileText,
  Image as ImageIcon,
  Video,
  MoreVertical,
  Cloud,
  HardDrive,
  Menu,
  Download,
  RefreshCw,
  X,
  FolderPlus,
  ArrowLeft,
  Grid2X2,
  List,
  Pencil,
  FolderInput,
  Eye,
  LoaderCircle,
  Moon,
  Sun,
  Database,
  History,
  Copy,
  RotateCcw,
  Link
} from "lucide-react";

import "./App.css";

const API_URL = import.meta.env.VITE_API_URL;

function App() {
  const [files, setFiles] = useState([]);
  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [activeMenu, setActiveMenu] = useState(null);
  const [currentPrefix, setCurrentPrefix] = useState("");

  const [view, setView] = useState("dashboard");
  const [starredKeys, setStarredKeys] = useState([]);

  const [showFolderInput, setShowFolderInput] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");

  const [layout, setLayout] = useState("list");

  const [storage, setStorage] = useState({
    totalBytes: 0,
    totalFiles: 0
  });

  const [preview, setPreview] = useState(null);

  const [renameTarget, setRenameTarget] = useState(null);
  const [renameValue, setRenameValue] = useState("");

  const [moveTarget, setMoveTarget] = useState(null);
  const [moveDestination, setMoveDestination] = useState("");

  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem("clouddrive-theme") === "dark";
  });

  // VERSION HISTORY STATES

  const [versionTarget, setVersionTarget] = useState(null);
  const [versions, setVersions] = useState([]);
  const [versionLoading, setVersionLoading] = useState(false);

  // FILE SHARING STATES

  const [shareTarget, setShareTarget] = useState(null);
  const [shareExpiry, setShareExpiry] = useState(3600);
  const [shareUrl, setShareUrl] = useState("");
  const [shareLoading, setShareLoading] = useState(false);

  const fileInputRef = useRef(null);

  // THEME

  useEffect(() => {
    localStorage.setItem(
      "clouddrive-theme",
      darkMode ? "dark" : "light"
    );
  }, [darkMode]);

  const toggleTheme = () => {
    setDarkMode((previous) => !previous);
  };

  // API REQUEST

  const apiRequest = async (body) => {
    const session = await fetchAuthSession();

    const token = session.tokens?.accessToken?.toString();

    if (!token) {
      throw new Error(
        "Authentication token not found. Please login again."
      );
    }

    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(body)
    });

    const data = await response.json();

    if (!response.ok || data.error) {
      throw new Error(
        data.message || data.error || "Something went wrong"
      );
    }

    return data;
  };

  // STORAGE

  const fetchStorage = async () => {
    try {
      const data = await apiRequest({
        action: "storage"
      });

      setStorage({
        totalBytes: Number(data.totalBytes || 0),
        totalFiles: Number(data.totalFiles || 0)
      });

    } catch (error) {
      console.error("Storage loading failed:", error);
    }
  };

  // FILE LIST

  const fetchFiles = async (prefix = currentPrefix) => {
    try {
      setLoading(true);

      const data = await apiRequest({
        action: "list",
        prefix
      });

      setFiles(data.files || []);
      setFolders(data.folders || []);
      setStarredKeys(data.starred || []);

    } catch (error) {
      console.error(error);
      alert("Unable to load files: " + error.message);

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFiles("");
    fetchStorage();
  }, []);

  // FILE SIZE

  const formatFileSize = (size = 0) => {
    if (size < 1024) return `${size} B`;

    if (size < 1024 ** 2) {
      return `${(size / 1024).toFixed(2)} KB`;
    }

    if (size < 1024 ** 3) {
      return `${(size / 1024 ** 2).toFixed(2)} MB`;
    }

    return `${(size / 1024 ** 3).toFixed(2)} GB`;
  };

  const storagePercent = Math.min(
    100,
    (storage.totalBytes / (5 * 1024 ** 3)) * 100
  );

  // UPLOAD

  const handleUpload = async (e) => {
    const selected = Array.from(e.target.files || []);

    if (!selected.length) return;

    try {
      setLoading(true);

      for (const file of selected) {
        const fileKey = currentPrefix + file.name;

        const data = await apiRequest({
          action: "upload",
          fileName: fileKey,
          contentType: file.type || "application/octet-stream"
        });

        const uploadResponse = await fetch(data.uploadUrl, {
          method: "PUT",
          headers: {
            "Content-Type":
              file.type || "application/octet-stream"
          },
          body: file
        });

        if (!uploadResponse.ok) {
          throw new Error(`Upload failed: ${file.name}`);
        }
      }

      alert("Upload completed successfully!");

      await fetchFiles(currentPrefix);
      await fetchStorage();

    } catch (error) {
      alert(error.message);

    } finally {
      setLoading(false);
      e.target.value = "";
    }
  };

  // FILE URL

  const getFileUrl = async (fileKey, action = "open") => {
    const data = await apiRequest({
      action,
      fileName: fileKey
    });

    const url = data.url || data.downloadUrl;

    if (!url) {
      throw new Error("File URL not received");
    }

    return url;
  };

  // OPEN FILE

  const openFile = async (fileKey) => {
    const tab = window.open("about:blank", "_blank");

    try {
      const url = await getFileUrl(fileKey, "open");

      if (tab) {
        tab.location.href = url;
      } else {
        window.location.href = url;
      }

    } catch (error) {
      tab?.close();
      alert(error.message);
    }
  };

  // PREVIEW

  const previewFile = async (file) => {
    const name = file.name || file.key;
    const ext = name.split(".").pop().toLowerCase();

    const supported = [
      "png", "jpg", "jpeg", "gif",
      "webp", "bmp", "svg", "pdf",
      "mp4", "webm", "mov", "ogg"
    ];

    if (!supported.includes(ext)) {
      await openFile(file.key);
      return;
    }

    try {
      setPreview({
        loading: true,
        name,
        type: ext,
        url: ""
      });

      const url = await getFileUrl(file.key, "open");

      setPreview({
        loading: false,
        name,
        type: ext,
        url
      });

    } catch (error) {
      setPreview(null);
      alert(error.message);
    }
  };

  // DOWNLOAD

  const downloadFile = async (fileKey) => {
    try {
      const data = await apiRequest({
        action: "download",
        fileName: fileKey
      });

      const url = data.downloadUrl || data.url;

      if (!url) {
        throw new Error("Download URL not received");
      }

      const link = document.createElement("a");

      link.href = url;
      link.download = fileKey.split("/").pop();

      document.body.appendChild(link);
      link.click();
      link.remove();

    } catch (error) {
      alert(error.message);
    }

    setActiveMenu(null);
  };

  // DELETE FILE

  const deleteFile = async (fileKey) => {
    if (!window.confirm("Delete this file?")) return;

    try {
      setLoading(true);

      await apiRequest({
        action: "delete",
        fileName: fileKey
      });

      await fetchFiles(currentPrefix);
      await fetchStorage();

    } catch (error) {
      alert(error.message);

    } finally {
      setLoading(false);
      setActiveMenu(null);
    }
  };

  // STAR

  const toggleStar = async (fileKey) => {
    try {
      const isStarred = starredKeys.includes(fileKey);

      const data = await apiRequest({
        action: isStarred ? "unstar" : "star",
        fileName: fileKey
      });

      setStarredKeys(data.starred || []);

      await fetchFiles(currentPrefix);

    } catch (error) {
      alert(error.message);
    }

    setActiveMenu(null);
  };

  // CREATE FOLDER

  const createFolder = async () => {
    const name = newFolderName.trim();

    if (!name) {
      alert("Enter folder name");
      return;
    }

    try {
      setLoading(true);

      await apiRequest({
        action: "createFolder",
        folderName: name,
        prefix: currentPrefix
      });

      setNewFolderName("");
      setShowFolderInput(false);

      await fetchFiles(currentPrefix);

    } catch (error) {
      alert(error.message);

    } finally {
      setLoading(false);
    }
  };

  // DELETE FOLDER

  const deleteFolder = async (folderKey) => {
    if (!window.confirm("Delete this folder and all files inside it?")) {
      return;
    }

    try {
      setLoading(true);

      await apiRequest({
        action: "deleteFolder",
        folderName: folderKey
      });

      await fetchFiles(currentPrefix);
      await fetchStorage();

    } catch (error) {
      alert(error.message);

    } finally {
      setLoading(false);
    }
  };

  // OPEN FOLDER

  const openFolder = (folderKey) => {
    setCurrentPrefix(folderKey);
    setView("files");
    fetchFiles(folderKey);
  };

  // BACK

  const goBack = () => {
    const parts = currentPrefix.split("/").filter(Boolean);

    parts.pop();

    const prefix = parts.length
      ? parts.join("/") + "/"
      : "";

    setCurrentPrefix(prefix);
    fetchFiles(prefix);
  };

  // RENAME

  const startRename = (file) => {
    setRenameTarget(file);

    setRenameValue(
      (file.name || file.key).split("/").pop()
    );

    setActiveMenu(null);
  };

  const renameFile = async () => {
    const newName = renameValue.trim();

    if (!newName || !renameTarget) return;

    if (newName.includes("/") || newName.includes("\\")) {
      alert("Invalid file name");
      return;
    }

    const oldKey = renameTarget.key;

    try {
      setLoading(true);

      await apiRequest({
        action: "rename",
        oldName: oldKey,
        newName,
        fileName: oldKey
      });

      setRenameTarget(null);
      setRenameValue("");

      await fetchFiles(currentPrefix);
      await fetchStorage();

    } catch (error) {
      alert("Rename failed: " + error.message);

    } finally {
      setLoading(false);
    }
  };

  // MOVE

  const startMove = (file) => {
    setMoveTarget(file);
    setMoveDestination("");
    setActiveMenu(null);
  };

  const moveFile = async () => {
    if (!moveTarget) return;

    const oldKey = moveTarget.key;
    const destinationPrefix = moveDestination;

    const newKey =
      destinationPrefix + oldKey.split("/").pop();

    if (newKey === oldKey) {
      alert("File is already in this location.");
      return;
    }

    try {
      setLoading(true);

      await apiRequest({
        action: "move",
        oldName: oldKey,
        fileName: oldKey,
        destinationPrefix,
        newPrefix: destinationPrefix
      });

      setMoveTarget(null);

      await fetchFiles(currentPrefix);
      await fetchStorage();

    } catch (error) {
      alert("Move failed: " + error.message);

    } finally {
      setLoading(false);
    }
  };

  // VERSION HISTORY

  const openVersionHistory = async (file) => {
    setVersionTarget(file);
    setVersions([]);
    setActiveMenu(null);

    try {
      setVersionLoading(true);

      const data = await apiRequest({
        action: "versionHistory",
        fileName: file.key
      });

      setVersions(data.versions || []);

    } catch (error) {
      alert("Unable to load version history: " + error.message);
      setVersionTarget(null);

    } finally {
      setVersionLoading(false);
    }
  };

  // RESTORE VERSION

  const restoreVersion = async (versionId) => {
    if (!versionTarget) return;

    const confirmed = window.confirm(
      "Are you sure you want to restore this version?"
    );

    if (!confirmed) return;

    try {
      setVersionLoading(true);

      await apiRequest({
        action: "restoreVersion",
        fileName: versionTarget.key,
        versionId
      });

      alert("File version restored successfully!");

      const data = await apiRequest({
        action: "versionHistory",
        fileName: versionTarget.key
      });

      setVersions(data.versions || []);

      await fetchFiles(currentPrefix);
      await fetchStorage();

    } catch (error) {
      alert("Restore failed: " + error.message);

    } finally {
      setVersionLoading(false);
    }
  };

  // FILE SHARING

  const openShareModal = (file) => {
    setShareTarget(file);
    setShareExpiry(3600);
    setShareUrl("");
    setShareLoading(false);
    setActiveMenu(null);
  };

  const generateShareLink = async () => {
    if (!shareTarget) return;

    try {
      setShareLoading(true);

      const data = await apiRequest({
        action: "share",
        fileName: shareTarget.key,
        expiresIn: Number(shareExpiry)
      });

      setShareUrl(data.shareUrl);

    } catch (error) {
      alert("Share link generation failed: " + error.message);

    } finally {
      setShareLoading(false);
    }
  };

  const copyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      alert("Share link copied!");

    } catch (error) {
      alert("Unable to copy link.");
    }
  };

  // ICON

  const getFileIcon = (fileName) => {
    const ext = fileName.split(".").pop().toLowerCase();

    if (
      ["png", "jpg", "jpeg", "gif", "webp", "bmp", "svg"]
        .includes(ext)
    ) {
      return ImageIcon;
    }

    if (
      ["mp4", "mov", "avi", "mkv", "webm"]
        .includes(ext)
    ) {
      return Video;
    }

    return FileText;
  };

  // FILTER

  const filteredFiles = files.filter((file) => {
    const name = file.name || file.key || "";

    return (
      name.toLowerCase().includes(searchTerm.toLowerCase()) &&
      (view !== "starred" || starredKeys.includes(file.key))
    );
  });

  const folderColors = [
    "#6366f1",
    "#0ea5e9",
    "#ec4899",
    "#f59e0b"
  ];

  const changeView = (nextView) => {
    setView(nextView);
    setCurrentPrefix("");
    setSearchTerm("");
    fetchFiles("");
  };
  return (
    <div
      className={`app-container ${
        darkMode ? "dark-theme" : "light-theme"
      }`}
    >

      {/* SIDEBAR */}

      <aside className="sidebar">

        <div className="brand">
          <div className="brand-icon">
            <Cloud size={25} />
          </div>

          <h2>
            Cloud<span>Drive</span>
          </h2>
        </div>

        <button
          className="new-button"
          onClick={() => fileInputRef.current?.click()}
        >
          <Plus size={19} />
          New Upload
        </button>

        <p className="menu-label">MENU</p>

        <nav className="navigation">

          <a
            className={`nav-item ${
              view === "dashboard" ? "active" : ""
            }`}
            onClick={() => changeView("dashboard")}
          >
            <LayoutDashboard size={19} />
            Dashboard
          </a>

          <a
            className={`nav-item ${
              view === "files" ? "active" : ""
            }`}
            onClick={() => changeView("files")}
          >
            <FolderOpen size={19} />
            My Files
          </a>

          <a
            className={`nav-item ${
              view === "starred" ? "active" : ""
            }`}
            onClick={() => changeView("starred")}
          >
            <Star size={19} />
            Starred
          </a>

          <a className="nav-item">
            <Clock size={19} />
            Recent
          </a>

          <a className="nav-item">
            <Share2 size={19} />
            Shared with me
          </a>

          <a className="nav-item">
            <Trash2 size={19} />
            Trash
          </a>

        </nav>

        <div className="storage-card">

          <div className="storage-heading">
            <HardDrive size={19} />
            <span>AWS S3 Storage</span>
          </div>

          <div className="storage-bar">
            <div
              className="storage-progress"
              style={{ width: `${storagePercent}%` }}
            />
          </div>

          <p>
            {formatFileSize(storage.totalBytes)} used ·{" "}
            {storage.totalFiles} files
          </p>

          <p className="storage-note">
            Actual bucket usage
          </p>

        </div>

        <div className="sidebar-bottom">
          <a className="nav-item">
            <Settings size={19} />
            Settings
          </a>
        </div>

      </aside>

      {/* MAIN */}

      <main className="main-content">

        <header className="topbar">

          <button className="mobile-menu">
            <Menu />
          </button>

          <div className="search-box">
            <Search size={19} />

            <input
              placeholder="Search your files and folders..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />

            {searchTerm && (
              <button onClick={() => setSearchTerm("")}>
                <X size={16} />
              </button>
            )}
          </div>

          <div className="topbar-actions">

            <button
              className="theme-toggle"
              onClick={toggleTheme}
              title={darkMode ? "Light Mode" : "Dark Mode"}
            >
              {darkMode ? (
                <Sun size={20} />
              ) : (
                <Moon size={20} />
              )}
            </button>

            <button className="notification">
              <Bell size={20} />
              <span />
            </button>

            <div className="profile">
              <div className="avatar">J</div>

              <div>
                <h4>Jagadeesh</h4>
                <p>Personal Account</p>
              </div>
            </div>

          </div>

        </header>

        <section className="dashboard">

          {/* WELCOME */}

          <div className="welcome-section">

            <div>
              <p className="welcome-label">
                CLOUD STORAGE DASHBOARD
              </p>

              <h1>
                {view === "starred"
                  ? "Starred Files ⭐"
                  : view === "files"
                  ? "My Files 📁"
                  : "Welcome back 👋"}
              </h1>

              <p className="welcome-description">
                Manage your files and keep everything organized.
              </p>
            </div>

            <button
              className="upload-button"
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
            >
              <Upload size={18} />
              Upload Files
            </button>

            <input
              type="file"
              multiple
              ref={fileInputRef}
              hidden
              onChange={handleUpload}
            />

          </div>

          {/* OVERVIEW */}

          {view === "dashboard" && (
            <div className="overview-grid">

              <div className="overview-card purple-card">
                <div className="card-top">
                  <div className="overview-icon">
                    <Cloud size={23} />
                  </div>
                  <span>Live</span>
                </div>

                <h2>{storage.totalFiles}</h2>
                <p>Total Files</p>
              </div>

              <div className="overview-card blue-card">
                <div className="card-top">
                  <div className="overview-icon">
                    <FolderOpen size={23} />
                  </div>
                  <span>Active</span>
                </div>

                <h2>{folders.length}</h2>
                <p>Total Folders</p>
              </div>

              <div className="overview-card green-card">
                <div className="card-top">
                  <div className="overview-icon">
                    <Star size={23} />
                  </div>
                  <span>Saved</span>
                </div>

                <h2>{starredKeys.length}</h2>
                <p>Starred Files</p>
              </div>

            </div>
          )}

          {/* PROVIDER CARDS */}

          {view === "dashboard" && (
            <section className="provider-section">

              <div className="section-heading">
                <div>
                  <h2>Cloud Storage Providers</h2>
                  <p>Connect and manage your cloud platforms</p>
                </div>

                <span className="provider-demo-label">
                  3 Platforms
                </span>
              </div>

              <div className="provider-grid">

                {[
                  {
                    name: "Dropbox",
                    className: "dropbox-logo",
                    icon: "✣"
                  },
                  {
                    name: "Google Drive",
                    className: "google-logo",
                    icon: "G"
                  },
                  {
                    name: "OneDrive",
                    className: "onedrive-logo",
                    icon: "☁"
                  }
                ].map((provider) => (

                  <div className="provider-card" key={provider.name}>

                    <div className="provider-heading">
                      <div className={`provider-logo ${provider.className}`}>
                        <span>{provider.icon}</span>
                      </div>

                      <div>
                        <h3>{provider.name}</h3>
                        <p>Cloud Storage</p>
                      </div>
                    </div>

                    <div className="provider-usage-row">
                      <span>0 GB Used</span>
                      <span>Not Connected</span>
                    </div>

                    <div className="provider-progress">
                      <div style={{ width: "0%" }} />
                    </div>

                    <div className="provider-footer">
                      <span>0% Used</span>

                      <button
                        className="connect-provider-btn"
                        onClick={() =>
                          alert(
                            `${provider.name} integration is coming soon!`
                          )
                        }
                      >
                        Connect Platform
                      </button>
                    </div>

                  </div>
                ))}

              </div>
            </section>
          )}

          {/* FOLDERS */}

          {view !== "starred" && (
            <>

              <div className="section-heading">
                <div>
                  <h2>Folders</h2>
                  <p>Organize your cloud files</p>
                </div>

                <button
                  onClick={() => setShowFolderInput(true)}
                >
                  <FolderPlus size={16} />
                  New Folder
                </button>
              </div>

              {showFolderInput && (
                <div className="folder-create-box">

                  <input
                    type="text"
                    placeholder="Enter folder name"
                    value={newFolderName}
                    onChange={(e) =>
                      setNewFolderName(e.target.value)
                    }
                    onKeyDown={(e) =>
                      e.key === "Enter" && createFolder()
                    }
                  />

                  <button onClick={createFolder}>
                    Create
                  </button>

                  <button
                    onClick={() => {
                      setShowFolderInput(false);
                      setNewFolderName("");
                    }}
                  >
                    Cancel
                  </button>

                </div>
              )}

              {currentPrefix && (
                <button className="back-folder" onClick={goBack}>
                  <ArrowLeft size={16} />
                  Back to previous folder
                </button>
              )}

              <div className="folder-grid">

                {folders
                  .filter((folder) =>
                    folder.name
                      .toLowerCase()
                      .includes(searchTerm.toLowerCase())
                  )
                  .map((folder, index) => (

                    <div
                      className="folder-card"
                      key={folder.key}
                      onDoubleClick={() => openFolder(folder.key)}
                    >

                      <div className="folder-top">

                        <div
                          className="folder-icon"
                          style={{
                            color: folderColors[index % 4],
                            background:
                              `${folderColors[index % 4]}15`
                          }}
                        >
                          <FolderOpen size={27} />
                        </div>

                        <button
                          onClick={() => deleteFolder(folder.key)}
                          title="Delete folder"
                        >
                          <Trash2 size={17} />
                        </button>

                      </div>

                      <h3 onClick={() => openFolder(folder.key)}>
                        {folder.name}
                      </h3>

                      <p>Open folder</p>

                    </div>

                  ))}

              </div>

            </>
          )}

          {/* FILE HEADING */}

          <div className="section-heading recent-heading">

            <div>
              <h2>
                {view === "starred"
                  ? "Starred Files"
                  : "Recent Files"}
              </h2>

              <p>Your cloud storage files</p>
            </div>

            <div className="file-view-controls">

              <button
                className={layout === "grid" ? "layout-active" : ""}
                title="Grid view"
                onClick={() => setLayout("grid")}
              >
                <Grid2X2 size={17} />
              </button>

              <button
                className={layout === "list" ? "layout-active" : ""}
                title="List view"
                onClick={() => setLayout("list")}
              >
                <List size={18} />
              </button>

              <button
                onClick={() => {
                  fetchFiles(currentPrefix);
                  fetchStorage();
                }}
                disabled={loading}
              >
                <RefreshCw size={16} />
                Refresh
              </button>

            </div>

          </div>

          {loading && (
            <div className="loading-line">
              <LoaderCircle size={16} className="spin" />
              Working...
            </div>
          )}

          {/* LIST VIEW */}

          {layout === "list" ? (

            <div className="files-table">

              <div className="table-header">
                <span>NAME</span>
                <span>TYPE</span>
                <span>SIZE</span>
                <span>MODIFIED</span>
                <span>ACTIONS</span>
              </div>

              {filteredFiles.length === 0 ? (
                <p className="empty-files">
                  {loading ? "Loading..." : "No files found."}
                </p>
              ) : (

                filteredFiles.map((file, index) => {

                  const fileName = file.name || file.key;
                  const Icon = getFileIcon(fileName);

                  const extension = fileName.includes(".")
                    ? fileName.split(".").pop().toUpperCase()
                    : "FILE";

                  const isStarred =
                    starredKeys.includes(file.key);

                  return (

                    <div
                      className="file-row"
                      key={file.key || index}
                    >

                      <div
                        className="file-name"
                        onClick={() => previewFile(file)}
                      >

                        <div className="file-icon">
                          <Icon size={22} />
                        </div>

                        <span>
                          {fileName.split("/").pop()}
                        </span>

                      </div>

                      <span className="file-type">
                        {extension}
                      </span>

                      <span>
                        {formatFileSize(file.size)}
                      </span>

                      <span>
                        {file.lastModified
                          ? new Date(
                              file.lastModified
                            ).toLocaleDateString()
                          : "Unknown"}
                      </span>

                      <div className="file-menu-wrap">

                        <button
                          className="more-button"
                          onClick={() =>
                            setActiveMenu(
                              activeMenu === file.key
                                ? null
                                : file.key
                            )
                          }
                        >
                          <MoreVertical size={19} />
                        </button>

                        {activeMenu === file.key && (
                          <div className="file-actions-menu">

                            <button
                              onClick={() => {
                                setActiveMenu(null);
                                previewFile(file);
                              }}
                            >
                              <Eye size={16} />
                              Preview
                            </button>

                            <button
                              onClick={() => downloadFile(file.key)}
                            >
                              <Download size={16} />
                              Download
                            </button>

                            <button
                              onClick={() => toggleStar(file.key)}
                            >
                              <Star size={16} />
                              {isStarred ? "Unstar" : "Add to Starred"}
                            </button>

                            <button
                              onClick={() => startRename(file)}
                            >
                              <Pencil size={16} />
                              Rename
                            </button>

                            <button
                              onClick={() => openVersionHistory(file)}
                            >
                              <History size={16} />
                              Version History
                            </button>

                            <button
                              onClick={() => openShareModal(file)}
                            >
                              <Share2 size={16} />
                              Share File
                            </button>

                            <button
                              onClick={() => startMove(file)}
                            >
                              <FolderInput size={16} />
                              Move to folder
                            </button>

                            <button
                              onClick={() => deleteFile(file.key)}
                            >
                              <Trash2 size={16} />
                              Delete
                            </button>

                          </div>
                        )}

                      </div>

                    </div>

                  );
                })

              )}

            </div>

          ) : (

            /* GRID VIEW */

            <div className="file-grid">

              {filteredFiles.length === 0 ? (
                <p className="empty-files">
                  {loading ? "Loading..." : "No files found."}
                </p>
              ) : (

                filteredFiles.map((file) => {

                  const Icon = getFileIcon(
                    file.name || file.key
                  );

                  return (

                    <div
                      className="file-grid-card"
                      key={file.key}
                    >

                      <div
                        className="file-grid-icon"
                        onClick={() => previewFile(file)}
                      >
                        <Icon size={30} />
                      </div>

                      <button
                        className="grid-more-button"
                        onClick={() =>
                          setActiveMenu(
                            activeMenu === file.key
                              ? null
                              : file.key
                          )
                        }
                      >
                        <MoreVertical size={18} />
                      </button>

                      <h3
                        title={file.key}
                        onClick={() => previewFile(file)}
                      >
                        {(file.name || file.key).split("/").pop()}
                      </h3>

                      <p>{formatFileSize(file.size)}</p>

                      {activeMenu === file.key && (
                        <div className="file-actions-menu grid-actions-menu">

                          <button
                            onClick={() => {
                              setActiveMenu(null);
                              previewFile(file);
                            }}
                          >
                            <Eye size={16} />
                            Preview
                          </button>

                          <button
                            onClick={() => downloadFile(file.key)}
                          >
                            <Download size={16} />
                            Download
                          </button>

                          <button
                            onClick={() => toggleStar(file.key)}
                          >
                            <Star size={16} />
                            {starredKeys.includes(file.key)
                              ? "Unstar"
                              : "Add to Starred"}
                          </button>

                          <button
                            onClick={() => startRename(file)}
                          >
                            <Pencil size={16} />
                            Rename
                          </button>

                          <button
                            onClick={() => openVersionHistory(file)}
                          >
                            <History size={16} />
                            Version History
                          </button>

                          <button
                            onClick={() => openShareModal(file)}
                          >
                            <Share2 size={16} />
                            Share File
                          </button>

                          <button
                            onClick={() => startMove(file)}
                          >
                            <FolderInput size={16} />
                            Move to folder
                          </button>

                          <button
                            onClick={() => deleteFile(file.key)}
                          >
                            <Trash2 size={16} />
                            Delete
                          </button>

                        </div>
                      )}

                    </div>

                  );
                })

              )}

            </div>

          )}

          <footer>
            © 2026 CloudDrive. Secure cloud storage for everyone.
          </footer>

        </section>

      </main>
      {/* PREVIEW MODAL */}

      {preview && (
        <div
          className="modal-backdrop"
          onClick={() => setPreview(null)}
        >
          <div
            className="preview-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-heading">
              <h3>{preview.name}</h3>

              <button onClick={() => setPreview(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="preview-content">

              {preview.loading ? (
                <div className="preview-loading">
                  <LoaderCircle className="spin" />
                  Loading preview...
                </div>
              ) : [
                "png", "jpg", "jpeg", "gif",
                "webp", "bmp", "svg"
              ].includes(preview.type) ? (
                <img
                  src={preview.url}
                  alt={preview.name}
                />
              ) : preview.type === "pdf" ? (
                <iframe
                  title={preview.name}
                  src={preview.url}
                />
              ) : [
                "mp4", "webm", "mov", "ogg"
              ].includes(preview.type) ? (
                <video
                  src={preview.url}
                  controls
                  autoPlay
                />
              ) : (
                <a
                  href={preview.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open file
                </a>
              )}

            </div>
          </div>
        </div>
      )}

      {/* RENAME MODAL */}

      {renameTarget && (
        <div
          className="modal-backdrop"
          onClick={() => setRenameTarget(null)}
        >
          <div
            className="action-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-heading">
              <h3>Rename file</h3>

              <button onClick={() => setRenameTarget(null)}>
                <X size={20} />
              </button>
            </div>

            <input
              autoFocus
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onKeyDown={(e) =>
                e.key === "Enter" && renameFile()
              }
            />

            <div className="modal-buttons">

              <button
                className="secondary-button"
                onClick={() => setRenameTarget(null)}
              >
                Cancel
              </button>

              <button
                className="primary-button"
                onClick={renameFile}
                disabled={loading}
              >
                Rename
              </button>

            </div>
          </div>
        </div>
      )}

      {/* MOVE MODAL */}

      {moveTarget && (
        <div
          className="modal-backdrop"
          onClick={() => setMoveTarget(null)}
        >
          <div
            className="action-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-heading">
              <h3>Move file to folder</h3>

              <button onClick={() => setMoveTarget(null)}>
                <X size={20} />
              </button>
            </div>

            <label htmlFor="move-destination">
              Destination folder
            </label>

            <select
              id="move-destination"
              value={moveDestination}
              onChange={(e) =>
                setMoveDestination(e.target.value)
              }
            >
              <option value="">Root folder</option>

              {folders.map((folder) => (
                <option
                  key={folder.key}
                  value={folder.key}
                >
                  {folder.name}
                </option>
              ))}
            </select>

            <p className="modal-help">
              Choose the destination folder.
            </p>

            <div className="modal-buttons">

              <button
                className="secondary-button"
                onClick={() => setMoveTarget(null)}
              >
                Cancel
              </button>

              <button
                className="primary-button"
                onClick={moveFile}
                disabled={loading}
              >
                Move
              </button>

            </div>
          </div>
        </div>
      )}

      {/* VERSION HISTORY MODAL */}

      {versionTarget && (
        <div
          className="modal-backdrop"
          onClick={() => setVersionTarget(null)}
        >
          <div
            className="action-modal version-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="modal-heading">
              <div>
                <h3>
                  <History size={20} />
                  Version History
                </h3>

                <p className="modal-help">
                  {versionTarget.name || versionTarget.key}
                </p>
              </div>

              <button onClick={() => setVersionTarget(null)}>
                <X size={20} />
              </button>
            </div>

            {versionLoading ? (
              <div className="preview-loading">
                <LoaderCircle className="spin" />
                Loading versions...
              </div>
            ) : versions.length === 0 ? (
              <p className="empty-files">
                No previous versions found.
              </p>
            ) : (
              <div className="version-list">

                {versions.map((version) => (
                  <div
                    className="version-item"
                    key={version.versionId}
                  >

                    <div className="version-info">
                      <div className="version-title">
                        <History size={17} />

                        <strong>
                          {version.isLatest
                            ? "Current Version"
                            : "Previous Version"}
                        </strong>

                        {version.isLatest && (
                          <span className="version-badge">
                            Latest
                          </span>
                        )}
                      </div>

                      <p>
                        {version.lastModified
                          ? new Date(
                              version.lastModified
                            ).toLocaleString()
                          : "Unknown date"}
                      </p>

                      <p>
                        Size: {formatFileSize(version.size)}
                      </p>

                      <p
                        className="version-id"
                        title={version.versionId}
                      >
                        ID: {version.versionId}
                      </p>
                    </div>

                    {!version.isLatest && (
                      <button
                        className="secondary-button"
                        onClick={() =>
                          restoreVersion(version.versionId)
                        }
                        disabled={versionLoading}
                      >
                        <RotateCcw size={15} />
                        Restore
                      </button>
                    )}

                  </div>
                ))}

              </div>
            )}

            <div className="modal-buttons">
              <button
                className="secondary-button"
                onClick={() => setVersionTarget(null)}
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* SHARE FILE MODAL */}

      {shareTarget && (
        <div
          className="modal-backdrop"
          onClick={() => setShareTarget(null)}
        >
          <div
            className="action-modal share-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="modal-heading">
              <div>
                <h3>
                  <Share2 size={20} />
                  Share File
                </h3>

                <p className="modal-help">
                  {shareTarget.name || shareTarget.key}
                </p>
              </div>

              <button onClick={() => setShareTarget(null)}>
                <X size={20} />
              </button>
            </div>

            <label htmlFor="share-expiry">
              Link Expiration
            </label>

            <select
              id="share-expiry"
              value={shareExpiry}
              onChange={(e) => {
                setShareExpiry(Number(e.target.value));
                setShareUrl("");
              }}
            >
              <option value={3600}>1 Hour</option>
              <option value={86400}>1 Day</option>
              <option value={604800}>7 Days</option>
            </select>

            <p className="modal-help">
              Anyone with this link can access the file until it expires.
            </p>

            <button
              className="primary-button"
              onClick={generateShareLink}
              disabled={shareLoading}
            >
              {shareLoading ? (
                <>
                  <LoaderCircle className="spin" size={16} />
                  Generating...
                </>
              ) : (
                <>
                  <Link size={16} />
                  Generate Share Link
                </>
              )}
            </button>

            {shareUrl && (
              <div className="share-link-container">

                <label>Share Link</label>

                <div className="share-link-box">
                  <input
                    type="text"
                    readOnly
                    value={shareUrl}
                  />

                  <button
                    onClick={copyShareLink}
                    title="Copy link"
                  >
                    <Copy size={17} />
                  </button>
                </div>

                <p className="modal-help">
                  Your sharing link expires after{" "}
                  {shareExpiry === 3600
                    ? "1 hour"
                    : shareExpiry === 86400
                    ? "1 day"
                    : "7 days"}.
                </p>

              </div>
            )}

            <div className="modal-buttons">
              <button
                className="secondary-button"
                onClick={() => setShareTarget(null)}
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default App;
  