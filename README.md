# Ticket Management API

A Laravel-based REST API for managing support tickets with user assignments. Built with Laravel 13, SQL Server, and Sanctum authentication.

## Prerequisites

- PHP 8.3+
- Composer
- SQL Server 2019+ or SQL Server Express
- Node.js & npm (for frontend assets)

## Installation

### 1. Clone & Install Dependencies

```bash
cd homework
composer install
npm install
```

### 2. Environment Setup

Copy the `.env` template and configure database credentials:

```bash
cp .env.example .env
```

Edit `.env` and set your SQL Server connection:

```
DB_CONNECTION=sqlsrv
DB_HOST=127.0.0.1
DB_PORT=1433
DB_DATABASE=tickets
DB_USERNAME=sa
DB_PASSWORD=your_password
```

### 3. Generate Application Key

```bash
php artisan key:generate
```

### 4. Run Database Migrations

```bash
php artisan migrate
```

This creates the following tables:

- `users` - User accounts
- `tickets` - Support tickets

## Running the Project

### Start the Development Server

```bash
php artisan serve
```

The API will be available at `http://127.0.0.1:8000`

### View All Routes

```bash
php artisan route:list
```

## Project Structure

```
homework/
├── app/
│   ├── Http/
│   │   ├── Controllers/api/
│   │   │   ├── TicketController.php   # Ticket REST endpoints
│   │   │   └── UserController.php     # User REST endpoints
│   │   └── Resources/
│   │       └── TicketResource.php     # API response formatting
│   └── Models/
│       ├── User.php                   # User model with Sanctum
│       └── Ticket.php                 # Ticket model with relationships
├── database/
│   ├── migrations/                    # Database schema definitions
│   ├── factories/                     # Model factories for testing
│   └── seeders/                       # Data seeders
├── routes/
│   ├── api.php                        # API routes (authenticated)
│   └── web.php                        # Web routes
├── tests/                             # Unit and feature tests
└── config/                            # Application configuration
```

## API Endpoints

### Users


| Method   | Endpoint          | Description                |
| -------- | ----------------- | -------------------------- |
| `POST`   | `/api/users`      | Create a new user          |
| `GET`    | `/api/users/{id}` | Get user details           |
| `PUT`    | `/api/users/{id}` | Update user                |
| `DELETE` | `/api/users/{id}` | Delete user                |
| `GET`    | `api/reports`     | Get a report for each user |


### Tickets


| Method   | Endpoint            | Description         |
| -------- | ------------------- | ------------------- |
| `GET`    | `/api/tickets`      | List all tickets    |
| `POST`   | `/api/tickets`      | Create a new ticket |
| `GET`    | `/api/tickets/{id}` | Get ticket details  |
| `PUT`    | `/api/tickets/{id}` | Update ticket       |
| `DELETE` | `/api/tickets/{id}` | Delete ticket       |
| `GET`    | `/api/tickets-open` | Get open tickets    |


## Usage Examples (Postman)

### Create a User

**POST** `http://127.0.0.1:8000/api/users`

```json
{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "password123"
}
```

Response:

```json
{
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "created_at": "2026-05-11T12:00:00.000000Z"
}
```

### Create a Ticket

**POST** `http://127.0.0.1:8000/api/tickets`

```json
{
    "title": "Fix login bug",
    "description": "Users cannot log in with email",
    "status": "open",
    "priority": "high",
    "assigned_user_id": 1
}
```

**Note:** All fields are required:

- `title` - Short description (max 255 characters)
- `description` - Detailed description
- `status` - One of: `open`, `in_progress`, `closed` (default: `open`)
- `priority` - One of: `low`, `medium`, `high` (default: `medium`)
- `assigned_user_id` - Optional, must be an existing user ID

## Database Schema

### Users Table

```sql
CREATE TABLE users (
    id BIGINT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    email_verified_at DATETIME NULL,
    remember_token VARCHAR(100) NULL,
    created_at TIMESTAMP,
    updated_at TIMESTAMP
)
```

### Tickets Table

```sql
CREATE TABLE tickets (
    id BIGINT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    status ENUM('open', 'in_progress', 'closed') DEFAULT 'open',
    priority ENUM('low', 'medium', 'high') DEFAULT 'medium',
    assigned_user_id BIGINT NULL,
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    FOREIGN KEY (assigned_user_id) REFERENCES users(id) ON DELETE SET NULL
)
```

## Key Features

- **RESTful API** - Standard HTTP methods with proper status codes
- **Eloquent ORM** - Type-safe database queries
- **Request Validation** - Automatic input validation and error responses
- **API Resources** - Consistent JSON response formatting
- **Sanctum Authentication** - Token-based API security (configured, ready to use)
- **SQL Server Support** - Production-ready database
- **Migrations** - Version-controlled database schema

## חלק א': פתיחה מחדש אוטומטית לטיקטים בעדיפות גבוהה (מעל 48 שעות)

הלוגיקה של המבחן (טיקטים ב־`priority = high` ובסטטוס `in_progress` שלא עודכנו מעל 48 שעות — חוזרים ל־`open`) ממומשת בפקודת Artisan `**app:reopen-high-priority-ticket`** (`[app/Console/Commands/ReopenHighPriorityTicket.php](app/Console/Commands/ReopenHighPriorityTicket.php)`). ב־`[routes/console.php](routes/console.php)` הפקודה רשומה ב־Scheduler (כרגע `**hourly()**` — כל שעה).

**הפעלה אוטומטית ברקע:**

- **פיתוח:** להריץ `php artisan schedule:work` כדי שה־Scheduler יריץ משימות מתוזמנות במחשב המקומי.
- **פרודקשן:** להגדיר ב־cron קריאה **כל דקה** ל־`php artisan schedule:run` (כמתואר בתיעוד Laravel). Laravel יפעיל את הפקודה רק כשהגיע תורה לפי ההגדרה (למשל שעתית).

בלי להריץ את ה־Scheduler, הקוד והפקודה קיימים וניתן להריץ ידנית `php artisan app:reopen-high-priority-ticket` — אבל **לא תתבצע פתיחה מחדש אוטומטית ברקע**.

## שאילתא מורכבת - דוח משתמשים עם סטטיסטיקות דוחות

### תיאור השאילתא

השאילתא המורכבת נמצאת במתודה `report()` בקובץ [app/Http/Controllers/api/UserController.php](app/Http/Controllers/api/UserController.php).

זו שאילתא מתקדמת המייצרת דוח מפורט של משתמשים עם סטטיסטיקות על הדוחות שלהם:

```php
$report = User::withCount([
    'tickets as total_tickets',
    'tickets as in_progress_tickets' => function ($query) {
        $query->where('status', 'in_progress');
    },
    'tickets as closed_tickets' => function ($query) {
        $query->where('status', 'closed');
    },
    'tickets as high_priority_tickets' => function ($query) {
        $query->where('priority', 'high');
    }
])
->get()
->map(function ($user) {
    $user->completion_rate = $user->total_tickets > 0 
        ? round(($user->closed_tickets / $user->total_tickets) * 100, 2) . '%' 
        : '0%';    
    return $user;
});
```

### מה השאילתא עושה?

1. **ספירת דוחות לפי סטטוס:**
  - `total_tickets` - סה"כ דוחות למשתמש
  - `in_progress_tickets` - דוחות בסטטוס "in_progress"
  - `closed_tickets` - דוחות שהושלמו (סטטוס "closed")
2. **ספירת דוחות לפי עדכון:**
  - `high_priority_tickets` - דוחות בעדכון "high"
3. **חישוב אחוז השלמה (Completion Rate):**
  - לכל משתמש מחושב אחוז: `(closed_tickets / total_tickets) * 100`
  - אם אין דוחות, התוצאה היא "0%"

### איך להשתמש ב-API

**GET** `http://127.0.0.1:8000/api/users/report`

תגובה לדוגמה:

```json
[
    {
        "id": 1,
        "name": "John Doe",
        "email": "john@example.com",
        "total_tickets": 10,
        "in_progress_tickets": 3,
        "closed_tickets": 5,
        "high_priority_tickets": 2,
        "completion_rate": "50%"
    },
    {
        "id": 2,
        "name": "Jane Smith",
        "email": "jane@example.com",
        "total_tickets": 8,
        "in_progress_tickets": 1,
        "closed_tickets": 7,
        "high_priority_tickets": 1,
        "completion_rate": "87.5%"
    }
]
```

### יתרונות השאילתא

- **ספירה יעילה** - שאילתה יחידה עם ספירה מותנית במקום מספר שאילתות
- **ביצועים טובים** - משתמשת ב-`withCount()` שיעיל מאוד
- **חישוב מובנה** - חישוב אחוז ההשלמה עבור כל משתמש
- **תוצאה ברורה** - דוח מובנה ומדויק על כל משתמש

## חלק ב': שיפור `getOpenTickets()` (במקום Raw SQL)

### הקוד הבעייתי במקור

במטלה הוצג קטע קוד הבא:

```php
$tickets = DB::select("SELECT * FROM tickets WHERE status = 'open'");
return $tickets;
```

(`[getOpenTickets()` ב־`TicketController](app/Http/Controllers/api/TicketController.php)` — השורות המקוריות מופיעות בהערות.)

### מה הבעיות בגישה הישנה?

- **סיכון גדול לבאגים אם המשתמש ישלח קלט לא תואם**
- **אין שימוש במודל עצמו ובקשרים (מפתח זר לדוג')**
- **מקובל להשתמש ב query builder שמובנה בlaravel שמכיר את המודל עם הקשרים וסוגר פינות לבאגים**
- פחות קריא וקשה לתחזק

### הפתרון

```php
return Ticket::where('status', 'open')->get();
```

## חלק ג': הרצת הפרונטאנד

הפרויקט משלב **React עם Vite** (כניסת SPA דרך Blade):

1. `composer install`
2. `npm install`
3. הגדרת `.env` (העתק מ־`.env.example`) והרצת `php artisan key:generate` אם צריך
4. `php artisan migrate`

**דרך אחת (מומלץ לפיתוח):** `composer run dev` — מריץ בין השאר את שרת Laravel, את Vite (`npm run dev`) ושירותים נוספים לפי `[composer.json](composer.json)`.

**דרך חלופית:** שני טרמינלים — `php artisan serve` ו־`npm run dev`. לפתוח בדפדפן את כתובת שרת Laravel (למשל `http://127.0.0.1:8000`). נקודת הכניסה ל־SPA היא `[resources/views/welcome.blade.php](resources/views/welcome.blade.php)` (עם `@vite` ל־`resources/js/app.jsx`); ב־`[routes/web.php](routes/web.php)` הנתיב `/` מחזיר את התצוגה הזו.

**דף סטטי (`public/index.html`):** אפשר לפתוח `http://127.0.0.1:8000/index.html` בזמן ששרת Laravel רץ — אותו origin כך שכתובות יחסיות ל־`/api` עובדות מול ה־API.

## בונוס:

מימוש צד לקוח בreactjs

## License

The Laravel framework is open-sourced software licensed under the [MIT license](https://opensource.org/licenses/MIT).

## Security Vulnerabilities

If you discover a security vulnerability within Laravel, please send an e-mail to Taylor Otwell via [taylor@laravel.com](mailto:taylor@laravel.com). All security vulnerabilities will be promptly addressed.