# ShareList 接口使用指南

## 概述

ShareList 接口是为了支持读取分享链接中的目录内容而新增的功能。它允许用户浏览分享链接中的文件和文件夹，就像浏览普通的网盘目录一样。

## 接口定义

### ShareListManager 接口

```go
type ShareListManager interface {
    // ShareList 读取分享链接中指定目录的文件列表
    // shareURL: 分享链接
    // dir: 目录对象，包含分享信息和目录路径信息
    // args: 列表参数
    // 返回目录中的文件对象列表
    ShareList(ctx context.Context, shareURL string, dir model.Obj, args model.ShareListArgs) ([]model.Obj, error)
}
```

### 相关数据结构

#### ShareDirObject

```go
type ShareDirObject struct {
    Object
    ShareURL  string // 分享链接 URL
    Password  string // 提取码
    ShareID   string // 解析后的分享ID
    ShareType string // 分享类型 (baidu, quark, etc.)
}
```

#### ShareListArgs

```go
type ShareListArgs struct {
    ReqPath string // 请求路径
}
```

## 支持的驱动

目前已实现 ShareList 接口的驱动：

1. **百度网盘** (`baidu_netdisk`)
2. **夸克网盘** (`quark_uc`)

## 使用方法

### 1. 基本使用

```go
import (
    "context"
    "github.com/OpenListTeam/OpenList/v4/drivers/baidu_netdisk"
    "github.com/OpenListTeam/OpenList/v4/internal/model"
)

func listBaiduShare(ctx context.Context) {
    // 创建驱动实例
    driver := &baidu_netdisk.BaiduNetdisk{
        // 初始化配置...
    }

    // 分享链接信息
    shareURL := "https://pan.baidu.com/s/1abc123"
    password := "1234"

    // 创建根目录对象
    rootDir := &model.ShareDirObject{
        Object: model.Object{
            ID:       "0",
            Name:     "root",
            Path:     "/",
            IsFolder: true,
        },
        ShareURL:  shareURL,
        Password:  password,
        ShareType: "baidu",
    }

    // 创建参数
    args := model.ShareListArgs{
        ReqPath: "/",
    }

    // 获取文件列表
    files, err := driver.ShareList(ctx, shareURL, rootDir, args)
    if err != nil {
        // 处理错误
        return
    }

    // 处理文件列表
    for _, file := range files {
        fmt.Printf("文件: %s, 大小: %d\n", file.GetName(), file.GetSize())
    }
}
```

### 2. 目录导航

```go
func navigateShareDirectory(ctx context.Context, driver driver.ShareListManager, shareURL string, currentDir model.Obj) {
    args := model.ShareListArgs{
        ReqPath: currentDir.GetPath(),
    }

    files, err := driver.ShareList(ctx, shareURL, currentDir, args)
    if err != nil {
        log.Printf("读取目录失败: %v", err)
        return
    }

    for _, file := range files {
        if file.IsDir() {
            // 如果是目录，可以继续导航
            if shareDir, ok := file.(*model.ShareDirObject); ok {
                // shareDir 包含了完整的分享信息，可以用于下一级导航
                navigateShareDirectory(ctx, driver, shareURL, shareDir)
            }
        }
    }
}
```

### 3. 通用分享目录读取函数

```go
func ListShareDirectory(ctx context.Context, driverType string, shareURL string, password string) ([]model.Obj, error) {
    var shareListManager driver.ShareListManager

    switch driverType {
    case "baidu_netdisk":
        shareListManager = &baidu_netdisk.BaiduNetdisk{/* 配置 */}
    case "quark_uc":
        shareListManager = &quark_uc.QuarkOrUC{/* 配置 */}
    default:
        return nil, fmt.Errorf("不支持的驱动类型: %s", driverType)
    }

    rootDir := &model.ShareDirObject{
        Object: model.Object{
            ID:       "0",
            Name:     "root",
            Path:     "/",
            IsFolder: true,
        },
        ShareURL:  shareURL,
        Password:  password,
        ShareType: driverType,
    }

    args := model.ShareListArgs{
        ReqPath: "/",
    }

    return shareListManager.ShareList(ctx, shareURL, rootDir, args)
}
```

## 设计特点

### 1. 接口一致性

ShareList 方法的签名与现有的 List 方法保持一致，都使用 `dir model.Obj` 参数来传递目录信息。

### 2. 分享信息传递

通过 `ShareDirObject` 类型，分享链接的相关信息（URL、密码、类型等）可以在目录导航过程中保持传递。

### 3. 递归支持

返回的目录对象包含完整的分享信息，支持多层目录的递归访问。

### 4. 类型安全

使用强类型的结构体来确保分享信息的完整性和正确性。

## 错误处理

常见的错误情况：

1. **分享链接无效**: 返回 "解析分享链接失败" 错误
2. **提取码错误**: 返回 "提取码验证失败" 错误
3. **网络错误**: 返回相应的网络请求错误
4. **权限错误**: 返回 "获取分享访问令牌失败" 等错误

## 注意事项

1. **驱动初始化**: 使用前需要正确初始化驱动的配置参数
2. **分享链接格式**: 确保分享链接格式正确，符合对应平台的规范
3. **提取码**: 如果分享链接需要提取码，必须在 ShareDirObject 中正确设置
4. **并发安全**: 接口实现考虑了并发安全性，可以在多协程环境下使用

## 扩展支持

要为其他驱动添加 ShareList 支持，需要：

1. 实现 `ShareListManager` 接口
2. 添加接口声明: `var _ driver.ShareListManager = (*YourDriver)(nil)`
3. 实现相应的辅助方法来处理分享链接解析和文件列表获取

## 示例代码

完整的使用示例请参考 `examples/share_list_example.go` 文件。
