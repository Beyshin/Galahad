import json


import boto3
from botocore.client import Config
from botocore.exceptions import ClientError
from django.conf import settings
from django.contrib.auth.models import User, Group
from django.http.response import JsonResponse
from .models import Tag, File
from django.views.decorators.csrf import csrf_exempt
from rest_framework import generics
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import transaction
from django.utils import translation
from .serializers import TagSerializer

# Create your views here.

def test(request):
    return JsonResponse(File.objects.all())

@csrf_exempt
def login_user(request):
    if request.method == "POST":
        data = json.loads(request.body)

        username = data.get('username')
        password = data.get('password')

        print(username, password)

        try:
            user = authenticate(request, username=username, password=password)
            if user is not None:
                login(request, user)
                return JsonResponse({'status': 'logged_in', 'is_admin': user.is_superuser}, status=200)
            else:
                return JsonResponse({'status': 'failed'}, status=401)
        except ClientError as e:
            print(e)
    return JsonResponse({"error": "Method not allowed"}, status=405)

#POST /api/logout
@csrf_exempt
def logout_user(request):
    if request.method == "POST":
        logout(request)
        return JsonResponse({'status': 'logged_out'}, status=200)

    return JsonResponse({"error": "Method not allowed"}, status=405)

#POST /api/addFile
@csrf_exempt
def add_file(request):
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Unauthorized'}, status=401)

    if request.method == 'POST':

        file_name = request.POST.get('name')
        file_desc = request.POST.get('description')
        file_obj = request.FILES.get('file')

        extension = file_obj.name.split('.')[-1]

        print(f"Received name: {file_name}")
        print(f"Received description: {file_desc}")
        print(f"Received file: {file_obj}")

        if not file_obj:
            return JsonResponse({'error': 'no file provided'}, status=400)

        s3_client = boto3.client('s3', region_name=settings.AWS_REGION,
                                 aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
                                 aws_access_key_id=settings.AWS_ACCESS_KEY_ID, config=Config(signature_version='s3v4'))

        try:
            s3_client.upload_fileobj(
                file_obj,
                settings.AWS_BUCKET_NAME,
                file_obj.name,
                ExtraArgs={'ContentType': file_obj.content_type}
            )

            new_file = File.objects.create(
                name=file_name if file_name else file_obj.name,
                s3_key=file_obj.name,
                created_by=request.user,
                description=file_desc if file_desc else "",
                extension=extension,

            )

            tag_names = request.POST.getlist('tags')

            if tag_names:
                groups = request.user.groups.filter(name__in=tag_names)
                new_file.tags.set(groups)

            new_file.save()
        except ClientError as e:
            print(e)
            return JsonResponse({'error': 'Failed to upload to S3'}, status=500)
        except Exception as e:
            print(e)
            return JsonResponse({'error': 'Failed to save to database'}, status=500)

        return JsonResponse({"message": "file sucessfully added"}, status=201)
    else:
        return JsonResponse({"message": "method not allowed"}, status=405)

# POST /api/removeFile
@csrf_exempt
def remove_file(request):
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Unauthorized'}, status=401)

    if request.method == 'POST':
        s3_client = boto3.client('s3', region_name=settings.AWS_REGION, aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY, aws_access_key_id=settings.AWS_ACCESS_KEY_ID, config=Config(signature_version='s3v4'))
        bucket_name = settings.AWS_BUCKET_NAME

        data = json.loads(request.body)
        s3_key = data.get('s3_key')
        print(f"Received name: {s3_key}")
        try:
            s3_client.delete_object(Bucket=bucket_name, Key=s3_key)
            File.objects.filter(s3_key=s3_key).delete()
            return JsonResponse({"message": "file successfully removed"}, status=200)
        except Exception as e:
            return JsonResponse({"error": str(e)}, status=500)
    else:
        return JsonResponse({"message": "method not allowed"}, status=405)

# GET /api/files
def list_all_files(request):
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Unauthorized'}, status=401)

    if request.method == 'GET':
        s3_client = boto3.client('s3', region_name=settings.AWS_REGION, aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY, aws_access_key_id=settings.AWS_ACCESS_KEY_ID, config=Config(signature_version='s3v4'))

        try:
            files = File.objects.all()
            files_data = []
            for file in files:
                flag = False
                if file.created_by == request.user:
                    flag = True
                presigned_url = s3_client.generate_presigned_url(
                    'get_object',
                    Params={'Bucket': settings.AWS_BUCKET_NAME, 'Key': file.s3_key},
                    ExpiresIn=3600
                )
                files_data.append({
                    'id': str(file.id),
                    'name': file.name,
                    's3_key': file.s3_key,
                    's3_url': presigned_url,
                    'description': file.description,
                    'extension': file.extension,
                    'owner': flag
                })
            return JsonResponse({'files': files_data}, status=200)
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=400)
    else:
        return JsonResponse({"message": "method not allowed"}, status=405)

def list_files_by_user(request):
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Unauthorized'}, status=401)
    if request.method == 'GET':
        s3_client = boto3.client('s3', region_name=settings.AWS_REGION, aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY, aws_access_key_id=settings.AWS_ACCESS_KEY_ID, config=Config(signature_version='s3v4'))
        user = request.user
        files = File.objects.filter(created_by=user)
        files_data = []
        for file in files:
            presigned_url = s3_client.generate_presigned_url(
                'get_object',
                Params={'Bucket': settings.AWS_BUCKET_NAME, 'Key': file.s3_key},
                ExpiresIn=3600
            )

            files_data.append({
                'id': str(file.id),
                'name': file.name,
                's3_key': file.s3_key,
                's3_url': presigned_url,
                'description': file.description,
                'extension': file.extension,
                'owner': True
            })
        return JsonResponse({'files': files_data}, status=200)
    else:
        return JsonResponse({'error': 'method not allowed'}, status=405)


def list_files_by_share(request):
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Unauthorized'}, status=401)
    if request.method == 'GET':
        s3_client = boto3.client('s3', region_name=settings.AWS_REGION, aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY, aws_access_key_id=settings.AWS_ACCESS_KEY_ID, config=Config(signature_version='s3v4'))
        user = request.user

        files = File.objects.filter(shared_to_users=user)
        files_data = []

        for file in files:
            presigned_url = s3_client.generate_presigned_url(
                'get_object',
                Params={'Bucket': settings.AWS_BUCKET_NAME, 'Key': file.s3_key},
                ExpiresIn=3600
            )
            files_data.append({
                'id': str(file.id),
                'name': file.name,
                's3_key': file.s3_key,
                's3_url': presigned_url,
                'description': file.description,
                'extension': file.extension,
                'owner': False
            })

        return JsonResponse({'files': files_data}, status=200)
    else:
        return JsonResponse({'message': "method not allowed"}, status=405)


def list_files_by_group(request):
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Unauthorized'}, status=401)

    if request.method == 'GET':
        filter_group = request.GET.get('group')

        if not filter_group:
            return JsonResponse({'error': 'Group parameter is required'}, status=400)

        if not request.user.groups.filter(name=filter_group).exists():
            return JsonResponse({'error': 'Forbidden'}, status=403)



        print("GROUP TO FILTER BY: " + filter_group)
        files = File.objects.filter(tags__name=filter_group).distinct()
        files_data = []

        s3_client = boto3.client('s3', region_name=settings.AWS_REGION,
                                 aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
                                 aws_access_key_id=settings.AWS_ACCESS_KEY_ID, config=Config(signature_version='s3v4'))
        for file in files:
            flag = False
            if file.created_by == request.user:
                flag = True
            presigned_url = s3_client.generate_presigned_url(
                'get_object',
                Params={'Bucket': settings.AWS_BUCKET_NAME, 'Key': file.s3_key},
                ExpiresIn=3600
            )
            files_data.append({
                'id': str(file.id),
                'name': file.name,
                's3_key': file.s3_key,
                's3_url': presigned_url,
                'description': file.description,
                'extension': file.extension,
                'owner': flag
            })
        return JsonResponse({'files': files_data}, status=200)
    else:
        return JsonResponse({'error': 'method not allowed'}, status=405)

@csrf_exempt
def share_file(request):
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Unauthorized'}, status=401)
    if request.method == 'POST':
        data = json.loads(request.body)
        file_id = data.get('file_id')
        users_id = data.get('users_id')

        file = File.objects.get(id=file_id)

        for u_id in users_id:
            file.shared_to_users.add(u_id)

        return JsonResponse({'message': 'file shared'}, status=200)
    else:
        return JsonResponse({'error': 'method not allowed'}, status=405)

# GET /api/users
def get_users(request):
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Unauthorized'}, status=401)
    if request.method == 'GET':
        users = User.objects.all()
        users_data = []
        for user in users:
            users_data.append({
                'username': user.username,
                'id': user.id,
            })

        return JsonResponse({'users': users_data})
    else:
        return JsonResponse({"message": "method not allowed"}, status=405)

def get_user_groups(request):
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Unauthorized'}, status=401)
    if request.method == 'GET':
        user = request.user
        user_groups = list(user.groups.values_list('name', flat=True))
        print(user_groups)
        return JsonResponse({'user_groups': user_groups}, status=200)
    else:
        return JsonResponse({"message": "method not allowed"}, status=405)



def serialize_user(user):
    return {
        'id': user.id,
        'username': user.username,
        'is_admin': user.is_superuser,
        'groups': [group.name for group in user.groups.all()],
    }


# GET, POST /api/adminUsers - tylko dla administratorow
@csrf_exempt
def admin_users(request):
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Unauthorized'}, status=401)
    if not request.user.is_superuser:
        return JsonResponse({'error': 'Forbidden'}, status=403)

    if request.method == 'GET':
        users = User.objects.prefetch_related('groups').order_by('username')
        return JsonResponse({
            'users': [serialize_user(user) for user in users],
            'groups': list(Group.objects.order_by('name').values('id', 'name')),
        })
    if request.method == 'POST':
        return create_employee(request)
    return JsonResponse({'error': 'method not allowed'}, status=405)


def create_employee(request):
    try:
        data = json.loads(request.body)
    except ValueError:
        data = None
    if not isinstance(data, dict):
        return JsonResponse({'error': 'Invalid JSON'}, status=400)

    username = data.get('username')
    password = data.get('password')
    group_ids = data.get('groups', [])
    errors = {}

    # Uprawnienia na sztywno, zeby nie dalo sie tu utworzyc administratora.
    user = User(
        username=username.strip() if isinstance(username, str) else '',
        is_staff=False,
        is_superuser=False,
    )

    with translation.override('pl'):
        try:
            user.full_clean(exclude=['password'])
        except ValidationError as e:
            errors.update(e.message_dict)

        if not isinstance(password, str) or not password:
            errors['password'] = ['Hasło jest wymagane.']
        else:
            try:
                validate_password(password, user)
            except ValidationError as e:
                errors['password'] = list(e.messages)

    groups = []
    if not isinstance(group_ids, list) or not all(type(group_id) is int for group_id in group_ids):
        errors['groups'] = ['Nieprawidłowa lista grup.']
    else:
        groups = list(Group.objects.filter(id__in=group_ids))
        if len(groups) != len(set(group_ids)):
            errors['groups'] = ['Wybrana grupa nie istnieje.']

    if errors:
        return JsonResponse({'errors': errors}, status=400)

    user.set_password(password)
    with transaction.atomic():
        user.save()
        user.groups.set(groups)

    return JsonResponse({'user': serialize_user(user)}, status=201)


class TagListView(generics.ListAPIView):
    queryset = Tag.objects.all()
    serializer_class = TagSerializer
